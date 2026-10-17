import { project3D, worldPoint } from '../../../../lib/space.mjs';
import { investigationGraph } from './investigations.mjs';
import { graphView } from './view.mjs';
import { layoutGraph, layoutAttack, separateProjected, boundsOf } from './layout.mjs';
import { attackRoutes } from './attack-routes.mjs';
import { layoutSources } from './source-layout.mjs';
// Shared projection for both render modes; no React, DOM, storage or transport.
export function createGraphScene(nodes, links, investigation, options) {
    const story = investigationGraph(nodes, investigation, options.caseId);
    const graph = graphView(story.nodes, links, { ...options, focusIds: story.chainIds });
    const scene = options.chainOnly && story.active
        ? layoutAttack(graph.nodes.filter(node => story.chainIds.includes(node.id)), story.events)
        : !story.active && story.cases.length > 1 && !options.group && !options.query
            ? layoutSources(graph.nodes, story.cases)
            : layoutGraph(graph.nodes, [...graph.links, ...story.events.map(event => ({ source: event.sourceNode, target: event.targetNode }))]);
    const spatial = options.view === '3d', height = Math.max(900, ...scene.map(node => node.y + 100));
    const points = scene.map(node => spatial
        ? { id: node.id, ...project3D(worldPoint(node.x, node.y, 60, 1100, height), { yaw: options.yaw, pitch: .75, zoom: 1 }) }
        : { id: node.id, x: node.x, y: node.y });
    const positions = new Map((spatial ? separateProjected(points) : points).map(point => [point.id, point]));
    const routing = attackRoutes(story.events, positions, spatial);
    const frame = boundsOf([...positions.values(), ...routing.bounds], spatial);
    return { story, graph, scene, positions, routing, frame, spatial };
}
