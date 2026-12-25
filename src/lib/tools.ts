import { projects } from '../data/projects';
import { discoverTools } from './metrics.mjs';

// Share one build-time lookup between the hero and the project catalogue.
export const additionalTools: Promise<string[]> = discoverTools(projects);
