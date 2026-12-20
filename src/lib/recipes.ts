import type { MarkdownInstance } from 'astro';
import type { Ingredient } from './quantities';

type Recipe = { title: string; order: number; summary: string; yield?: string; prep: string; cook: string; ingredients: Ingredient[]; scale?: { label: string; base: number; default?: number; step: number; note?: string } };
const files = import.meta.glob<MarkdownInstance<Recipe>>('../recipes/*.md', { eager: true });
export const recipes = Object.entries(files).map(([path, module]) => ({
  slug: path.split('/').pop()!.replace(/\.md$/, ''), ...module
})).sort((a, b) => a.frontmatter.order - b.frontmatter.order);
