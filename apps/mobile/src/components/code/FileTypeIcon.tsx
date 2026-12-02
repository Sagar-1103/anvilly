import React from 'react';
import { Text, StyleSheet } from 'react-native';
import { FileCode2, FileText } from 'lucide-react-native';
import { useTheme } from '../../hooks/use-theme';

interface FileTypeIconProps {
  fileName: string;
  size?: number;
}

export function getLanguageLabel(filePath: string): string {
  const lower = filePath.toLowerCase();
  if (lower.endsWith('.tsx')) return 'TypeScript JSX';
  if (lower.endsWith('.jsx')) return 'JavaScript JSX';
  if (lower.endsWith('.ts')) return 'TypeScript';
  if (lower.endsWith('.js') || lower.endsWith('.mjs') || lower.endsWith('.cjs'))
    return 'JavaScript';
  if (lower.endsWith('.json')) return 'JSON';
  if (lower.endsWith('.css') || lower.endsWith('.scss')) return 'CSS';
  if (lower.endsWith('.html') || lower.endsWith('.htm')) return 'HTML';
  if (lower.endsWith('.svg')) return 'SVG';
  if (lower.endsWith('.md') || lower.endsWith('.mdx')) return 'Markdown';
  if (lower.endsWith('.toml') || lower.endsWith('.yaml') || lower.endsWith('.yml'))
    return 'Config';
  return 'Plain Text';
}

export function FileTypeIcon({ fileName, size = 14 }: FileTypeIconProps) {
  const { colors } = useTheme();
  const lower = fileName.toLowerCase();

  if (lower.endsWith('.tsx') || lower.endsWith('.jsx')) {
    return (
      <Text style={[styles.badge, { color: '#38BDF8', fontSize: 9 }]}>
        {lower.endsWith('.tsx') ? 'TSX' : 'JSX'}
      </Text>
    );
  }

  if (lower.endsWith('.ts')) {
    return (
      <Text style={[styles.badge, { color: '#60A5FA', fontSize: 9.5 }]}>
        TS
      </Text>
    );
  }

  if (lower.endsWith('.js') || lower.endsWith('.mjs') || lower.endsWith('.cjs')) {
    return (
      <Text style={[styles.badge, { color: '#FACC15', fontSize: 9.5 }]}>
        JS
      </Text>
    );
  }

  if (lower.endsWith('.css') || lower.endsWith('.scss')) {
    return (
      <Text style={[styles.badge, { color: '#818CF8', fontSize: 11 }]}>#</Text>
    );
  }

  if (lower.endsWith('.json')) {
    return (
      <Text style={[styles.badge, { color: '#F59E0B', fontSize: 10 }]}>
        {'{}'}
      </Text>
    );
  }

  if (lower.endsWith('.md') || lower.endsWith('.mdx')) {
    return (
      <Text
        style={[styles.badge, { color: colors.textSecondary, fontSize: 9.5 }]}
      >
        MD
      </Text>
    );
  }

  if (lower.endsWith('.html') || lower.endsWith('.svg')) {
    return <FileCode2 size={size} color="#FB923C" strokeWidth={1.9} />;
  }

  return <FileText size={size} color={colors.textSecondary} strokeWidth={1.8} />;
}

const styles = StyleSheet.create({
  badge: {
    fontWeight: '700',
    letterSpacing: -0.3,
    textAlign: 'center',
    minWidth: 20,
  },
});
