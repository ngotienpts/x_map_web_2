import { UIManager } from './uiManager.js';

export async function fetchNodeData(nodeIds) {
    const fetchPromises = nodeIds.map(async (nodeId) => {
        try {
            const response = await fetch(`https://api.xmap.vn/node/${nodeId}.json`);
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
            const data = await response.json();
            if (data.elements && data.elements.length > 0) {
                const node = data.elements[0];
                return [node.lon, node.lat];
            }
        } catch (error) {
            console.error(`Lỗi khi tải dữ liệu cho node ${nodeId}:`, error);
            return null;
        }
    });
    const results = await Promise.all(fetchPromises);
    return results.filter(coords => coords !== null);
}
