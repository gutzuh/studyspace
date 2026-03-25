export const OPENROUTER_MODELS = [
  {
    id: "google/gemma-3-27b-it:free",
    label: "Gemma 3 27B",
    profile: "Rapido",
  },
  {
    id: "meta-llama/llama-3.3-70b-instruct:free",
    label: "Llama 3.3 70B",
    profile: "Analitico",
  },
  {
    id: "mistralai/mistral-7b-instruct:free",
    label: "Mistral 7B Instruct",
    profile: "Equilibrado",
  },
] as const;

export const DEFAULT_MODEL = OPENROUTER_MODELS[0].id;

export function isFreeOpenRouterModel(model: string): boolean {
  return model.endsWith(":free");
}