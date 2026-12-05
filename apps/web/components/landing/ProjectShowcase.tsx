"use client";

import axios from "axios";
import { useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { BACKEND_URL } from "@/lib/config";
import { toast } from "sonner";
import { BackendProject, ShowcaseTabType } from "./showcase/types";
import ShowcaseHeader from "./showcase/ShowcaseHeader";
import ShowcaseTabs from "./showcase/ShowcaseTabs";
import ProjectCard from "./showcase/ProjectCard";
import ProjectDeleteModal from "./showcase/ProjectDeleteModal";
import ProjectEditModal from "../project/ProjectEditModal";
import ShowcaseSkeleton from "./showcase/ShowcaseSkeleton";
import ShowcaseEmptyState from "./showcase/ShowcaseEmptyState";

const gradients = [
  "from-zinc-800 to-zinc-900",
  "from-zinc-900 to-zinc-950",
  "from-zinc-800 to-zinc-950",
];

export default function ProjectShowcase() {
  const [activeTab, setActiveTab] = useState<ShowcaseTabType>("All Projects");
  const [searchQuery, setSearchQuery] = useState("");
  const [projects, setProjects] = useState<BackendProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [projectToEdit, setProjectToEdit] = useState<BackendProject | null>(null);
  const [refreshingThumbnailId, setRefreshingThumbnailId] = useState<string | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<BackendProject | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { data: session } = useSession();

  const getProjects = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${BACKEND_URL}/api/projects`, {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.jwtToken}`,
        },
      });
      const res = await response.data;

      if (res.success && Array.isArray(res.projects)) {
        setProjects(res.projects);
      }
    } catch (error) {
      console.error("Error fetching projects:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session?.jwtToken) {
      getProjects();
    } else {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    const handleClickOutside = () => setOpenMenuId(null);
    window.addEventListener("click", handleClickOutside);
    return () => window.removeEventListener("click", handleClickOutside);
  }, []);

  const handleDeleteConfirm = async () => {
    if (!projectToDelete) return;
    const id = projectToDelete.id;
    try {
      setIsDeleting(true);
      const response = await axios.delete(`${BACKEND_URL}/api/projects/${id}`, {
        headers: {
          Authorization: `Bearer ${session?.jwtToken}`,
        },
      });
      if (response.data?.success) {
        toast.success("Project deleted successfully");
        setProjects((prev) => prev.filter((p) => p.id !== id));
      } else {
        toast.error(response.data?.message || "Failed to delete project");
      }
    } catch (error) {
      console.error("Error deleting project:", error);
      toast.error("Failed to delete project");
    } finally {
      setIsDeleting(false);
      setProjectToDelete(null);
    }
  };

  const handleEditSave = async (newTitle: string, newDescription: string) => {
    if (!projectToEdit) return;
    const id = projectToEdit.id;
    try {
      const response = await axios.patch(
        `${BACKEND_URL}/api/projects/${id}`,
        {
          title: newTitle,
          description: newDescription,
        },
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session?.jwtToken}`,
          },
        }
      );

      if (response.data?.success) {
        toast.success("Project updated successfully");
        setProjects((prev) =>
          prev.map((p) =>
            p.id === id ? { ...p, title: newTitle, description: newDescription } : p
          )
        );
      } else {
        toast.error(response.data?.message || "Failed to update project");
        throw new Error(response.data?.message || "Failed to update project");
      }
    } catch (error: any) {
      console.error("Error updating project:", error);
      const msg = error.response?.data?.message || "Failed to update project";
      toast.error(msg);
      throw error;
    }
  };

  const handleRefreshThumbnail = async (project: BackendProject) => {
    if (refreshingThumbnailId) return;
    setOpenMenuId(null);
    setRefreshingThumbnailId(project.id);
    const toastId = toast.loading("Refreshing thumbnail...");
    try {
      const response = await axios.post(
        `${BACKEND_URL}/api/projects/${project.id}/refresh-thumbnail`,
        {},
        {
          headers: {
            Authorization: `Bearer ${session?.jwtToken}`,
          },
        }
      );

      if (response.data?.success && response.data?.previewImage) {
        setProjects((prev) =>
          prev.map((p) =>
            p.id === project.id
              ? { ...p, previewImage: response.data.previewImage }
              : p
          )
        );
        toast.success("Thumbnail refreshed", { id: toastId });
      } else {
        toast.error(response.data?.message || "Failed to refresh thumbnail", {
          id: toastId,
        });
      }
    } catch (error: any) {
      console.error("Error refreshing thumbnail:", error);
      const msg = error.response?.data?.message || "Failed to refresh thumbnail";
      toast.error(msg, { id: toastId });
    } finally {
      setRefreshingThumbnailId(null);
    }
  };

  const filteredProjects = projects
    .filter((p) => {
      if (activeTab === "Web Apps") return p.template !== "node_react_native_expo";
      if (activeTab === "Mobile Apps") return p.template === "node_react_native_expo";

      const titleStr = p.title || "Untitled Project";
      const descStr = p.description || "";
      const promptStr = p.prompt || "";
      const matchesSearch =
        titleStr.toLowerCase().includes(searchQuery.toLowerCase()) ||
        descStr.toLowerCase().includes(searchQuery.toLowerCase()) ||
        promptStr.toLowerCase().includes(searchQuery.toLowerCase());

      return matchesSearch;
    })
    .sort(
      (a, b) =>
        new Date(b.createdAt || b.updatedAt).getTime() -
        new Date(a.createdAt || a.updatedAt).getTime()
    );

  return (
    <section id="projects" className="relative py-8 sm:py-10 px-4 sm:px-6 max-w-7xl mx-auto w-full">
      {/* 1. Header & Search Filter */}
      <ShowcaseHeader
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
      />

      {/* 2. Navigation Filter Tabs */}
      <ShowcaseTabs
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      {/* 3. Projects Grid / Skeleton / Empty State */}
      {loading ? (
        <ShowcaseSkeleton />
      ) : filteredProjects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProjects.map((project, idx) => (
            <ProjectCard
              key={project.id}
              project={project}
              gradient={gradients[idx % gradients.length]}
              isMenuOpen={openMenuId === project.id}
              isRefreshingThumbnail={refreshingThumbnailId === project.id}
              onToggleMenu={() =>
                setOpenMenuId(openMenuId === project.id ? null : project.id)
              }
              onSelectEdit={() => {
                setOpenMenuId(null);
                setProjectToEdit(project);
              }}
              onRefreshThumbnail={() => handleRefreshThumbnail(project)}
              onSelectDelete={() => {
                setOpenMenuId(null);
                setProjectToDelete(project);
              }}
            />
          ))}
        </div>
      ) : (
        <ShowcaseEmptyState
          searchQuery={searchQuery}
          activeTab={activeTab}
          onClearSearch={() => setSearchQuery("")}
          onSelectTab={(tab) => setActiveTab(tab)}
        />
      )}

      {/* 4. Edit Project Modal */}
      <ProjectEditModal
        isOpen={!!projectToEdit}
        project={projectToEdit}
        onClose={() => setProjectToEdit(null)}
        onSave={handleEditSave}
      />

      {/* 5. Delete Confirmation Modal */}
      <ProjectDeleteModal
        project={projectToDelete}
        isDeleting={isDeleting}
        onCancel={() => setProjectToDelete(null)}
        onConfirmDelete={handleDeleteConfirm}
      />
    </section>
  );
}
