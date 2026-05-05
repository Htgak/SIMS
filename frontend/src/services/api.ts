import axios from 'axios';

const api = axios.create({
    baseURL: 'http://localhost:8000/api/v1',
    headers: {
        'Content-Type': 'application/json',
    },
});

export const getProducts = async () => {
    const response = await api.get('/products');
    return response.data;
};

export const getDashboardStats = async () => {
    const response = await api.get('/dashboard/all-stats');
    return response.data;
};

export const getPrediction = async (productId: number, price: number) => {
    const response = await api.post('/ml/predict', { product_id: productId, price });
    return response.data;
};

export const createProduct = async (data: any) => {
    const response = await api.post('/products', data);
    return response.data;
};

export const updateProduct = async (id: number, data: any) => {
    const response = await api.put(`/products/${id}`, data);
    return response.data;
};

export const deleteProduct = async (id: number) => {
    const response = await api.delete(`/products/${id}`);
    return response.data;
};


export const putAwayItem = async (locationQr: string, productBarcode: string, quantity: number) => {
    const response = await api.post('/wms/putaway', {
        location_qr: locationQr,
        product_barcode: productBarcode,
        quantity
    });
    return response.data;
};

export const createLocation = async (name: string, qrCode: string, type: string) => {
    const response = await api.post('/wms/locations', { name, qr_code: qrCode, type });
    return response.data;
};

export const getLocations = async () => {
    const response = await api.get('/wms/locations');
    return response.data;
};

// ========== INBOUND APIS ==========

export const createASN = async (data: any) => {
    const response = await api.post('/inbound/asn', data);
    return response.data;
};

export const getShipments = async (status?: string) => {
    const response = await api.get('/inbound/asn', { params: { status } });
    return response.data;
};

export const getLiveVehicles = async () => {
    const response = await api.get('/inbound/vehicle/live');
    return response.data;
};

export const updateVehicleLocation = async (shipmentId: number, lat: number, lng: number, note?: string) => {
    const response = await api.post(`/inbound/vehicle/${shipmentId}/location`, {
        latitude: lat,
        longitude: lng,
        status_note: note
    });
    return response.data;
};

export const getInboundMetrics = async () => {
    const response = await api.get('/inbound/dashboard/inbound/metrics');
    return response.data;
};

// ========== INVENTORY APIS ==========

export const getDetailedInventory = async () => {
    const response = await api.get('/inventory/detailed');
    return response.data;
};

export const getInventorySummary = async () => {
    const response = await api.get('/inventory/summary');
    return response.data;
};

export const searchInventory = async (params: {
    name?: string;
    barcode?: string;
    category?: string;
    location?: string;
    min_qty?: number;
    max_qty?: number;
}) => {
    const queryParams = new URLSearchParams();
    if (params.name) queryParams.append('name', params.name);
    if (params.barcode) queryParams.append('barcode', params.barcode);
    if (params.category) queryParams.append('category', params.category);
    if (params.location) queryParams.append('location', params.location);
    if (params.min_qty !== undefined) queryParams.append('min_qty', params.min_qty.toString());
    if (params.max_qty !== undefined) queryParams.append('max_qty', params.max_qty.toString());

    const response = await api.get(`/inventory/search?${queryParams.toString()}`);
    return response.data;
};

export const updateInventoryItem = async (itemId: number, data: {
    quantity?: number;
    location_id?: number;
    batch_number?: string;
}) => {
    const response = await api.put(`/inventory/${itemId}`, data);
    return response.data;
};

export const getAllLocations = async () => {
    const response = await api.get('/locations');
    return response.data;
};

export const getAllCategories = async () => {
    const response = await api.get('/categories');
    return response.data;
};

export default api;

