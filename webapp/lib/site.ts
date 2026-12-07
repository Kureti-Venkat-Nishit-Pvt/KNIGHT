export const REPO_URL = process.env.NEXT_PUBLIC_REPO_URL ?? "https://github.com/Kureti-Venkat-Nishit-Pvt/KNIGHT";
export const SOURCE_BRANCH = process.env.NEXT_PUBLIC_SOURCE_BRANCH ?? "K_Test_2";

export function repoBlobUrl(path: string): string {
  return `${REPO_URL}/blob/${SOURCE_BRANCH}/${path}`;
}

export function repoTreeUrl(path = ""): string {
  return `${REPO_URL}/tree/${SOURCE_BRANCH}/${path}`;
}
