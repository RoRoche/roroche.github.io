import { projects } from '../data/projects';
import snapshots from '../data/project-docs.json';
import { collectProject } from './project-feed';

// Only the editorial catalogue can introduce new public pages.
export const tools = Promise.all(
  projects.map(async (project) => ({
    ...project,
    feed: await collectProject(
      project.name,
      snapshots[project.name],
      process.env.PROJECTS_OFFLINE === 'true'
        ? async () => new Response(null, { status: 503 })
        : fetch,
    ),
  })),
);
