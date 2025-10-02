export class Route {
  constructor(baseUrl = 'https://route.xmap.vn') {
    this.baseUrl = baseUrl;
  }

  // Static method - gọi trực tiếp từ class
  static async getRoute(latA, lonA, latB, lonB, baseUrl = 'https://route.xmap.vn') {
    const url = `${baseUrl}/${lonA},${latA}/${lonB},${latB}.json`;
    const response = await fetch(url);
    return await response.json();
  }

  // Instance method
  async getRouteInstance(latA, lonA, latB, lonB) {
    const url = `${this.baseUrl}/${lonA},${latA}/${lonB},${latB}.json`;
    const response = await fetch(url);
    return await response.json();
  }
}

window.Route = Route;
window.routeInstance = new Route();



