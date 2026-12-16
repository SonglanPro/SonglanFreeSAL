import type { Id, OwnerKind, Project } from './types';
export type ObjectInfo = { id: Id; kind: OwnerKind; parentId?: Id; layerId?: Id; definitionId?: string };
export function projectObjects(project: Project): Map<Id, ObjectInfo> {
  const objects = new Map<Id, ObjectInfo>();
  const effects = (items: Project['composition']['globalEffects'], parentId: Id, layerId?: Id) => { for (const effect of items) { objects.set(effect.id, { id: effect.id, kind: 'effect', parentId, layerId, definitionId: effect.definitionId }); if (effect.mask) objects.set(effect.mask.id, { id: effect.mask.id, kind: 'mask', parentId: effect.id, layerId }); } };
  objects.set(project.composition.id, { id: project.composition.id, kind: 'camera' });
  effects(project.composition.globalEffects, project.composition.id);
  for (const layer of project.layers) { objects.set(layer.id, { id: layer.id, kind: 'layer', layerId: layer.id }); if (layer.mask) objects.set(layer.mask.id, { id: layer.mask.id, kind: 'mask', parentId: layer.id, layerId: layer.id }); effects(layer.effects, layer.id, layer.id); }
  return objects;
}
export function dependencyCycle(edges: readonly [Id, Id][]): Id[] | undefined {
  const adjacency = new Map<Id, Id[]>();
  for (const [a, b] of edges) { const list = adjacency.get(a) ?? []; list.push(b); adjacency.set(a, list); }
  const complete = new Set<Id>(), path: Id[] = [], visiting = new Set<Id>();
  function visit(id: Id): Id[] | undefined { if (visiting.has(id)) return [...path.slice(path.indexOf(id)), id]; if (complete.has(id)) return; visiting.add(id); path.push(id); for (const next of adjacency.get(id) ?? []) { const cycle = visit(next); if (cycle) return cycle; } path.pop(); visiting.delete(id); complete.add(id); }
  for (const id of adjacency.keys()) { const cycle = visit(id); if (cycle) return cycle; }
}
