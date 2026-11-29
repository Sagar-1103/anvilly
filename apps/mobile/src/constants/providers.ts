export interface ModelOption {
  id: string;
  name: string;
  description: string;
  isDefault?: boolean;
}

export interface ProviderOption {
  id: string;
  name: string;
  defaultModel: string;
  placeholder: string;
  models: ModelOption[];
}

export const PROVIDERS: ProviderOption[] = [
  {
    id: 'openai',
    name: 'OpenAI',
    defaultModel: 'gpt-4o',
    placeholder: 'sk-proj-... or sk-...',
    models: [
      {
        id: 'gpt-4o',
        name: 'GPT-4o',
        description: 'Flagship model · Fast, intelligent & multimodal',
        isDefault: true,
      },
      {
        id: 'gpt-4o-mini',
        name: 'GPT-4o Mini',
        description: 'Efficient & affordable for straightforward tasks',
      },
      {
        id: 'o3-mini',
        name: 'o3-mini',
        description: 'Advanced reasoning model for complex logic',
      },
    ],
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    defaultModel: 'deepseek-chat',
    placeholder: 'sk-...',
    models: [
      {
        id: 'deepseek-chat',
        name: 'DeepSeek-V3',
        description: 'State-of-the-art chat & code generation',
        isDefault: true,
      },
      {
        id: 'deepseek-reasoner',
        name: 'DeepSeek-R1',
        description: 'Reasoning model with deep chain-of-thought',
      },
      {
        id: 'deepseek-flash',
        name: 'DeepSeek Flash',
        description: 'Ultra-low latency for instant responses',
      },
    ],
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    defaultModel: 'deepseek/deepseek-chat',
    placeholder: 'sk-or-...',
    models: [
      {
        id: 'deepseek/deepseek-chat',
        name: 'DeepSeek V3',
        description: 'Leading open weights architecture via OpenRouter',
        isDefault: true,
      },
      {
        id: 'anthropic/claude-sonnet-4.5',
        name: 'Claude Sonnet 4.5',
        description: 'Exceptional coding, design & system architecture',
      },
      {
        id: 'google/gemini-2.5-flash',
        name: 'Gemini 2.5 Flash',
        description: 'Fast multimodal generation with wide context',
      },
      {
        id: 'meta-llama/llama-3.3-70b-instruct',
        name: 'Llama 3.3 70B',
        description: 'Open source heavyweight from Meta',
      },
    ],
  },
];

export function getProviderConfig(providerId?: string): ProviderOption {
  if (!providerId) return PROVIDERS[0];
  const found = PROVIDERS.find((p) => p.id === providerId.toLowerCase());
  return found || PROVIDERS[0];
}

export function getProviderDisplayName(providerId?: string): string {
  if (!providerId) return 'Agent';
  const found = PROVIDERS.find((p) => p.id === providerId.toLowerCase());
  return found ? found.name : providerId.toUpperCase();
}

export function getProviderDefaultModel(providerId?: string): string {
  if (!providerId) return 'gpt-4o';
  const found = PROVIDERS.find((p) => p.id === providerId.toLowerCase());
  return found ? found.defaultModel : 'default';
}

export function getProviderPresets(providerId?: string): ModelOption[] {
  if (!providerId) return PROVIDERS[0].models;
  const found = PROVIDERS.find((p) => p.id === providerId.toLowerCase());
  return found ? found.models : [];
}
