import { useEffect, useState } from 'react';
import { getProducts } from '../services/api';
import { AlertCircle, CheckCircle } from 'lucide-react';

interface Product {
    id: number;
    name: string;
    category: string;
    stock_level: number;
    min_stock_level: number;
    price: number;
}

export function InventoryTable() {
    const [products, setProducts] = useState<Product[]>([]);

    useEffect(() => {
        loadData();
        const interval = setInterval(loadData, 5000); // Poll every 5s for real-time updates
        return () => clearInterval(interval);
    }, []);

    const loadData = async () => {
        try {
            const data = await getProducts();
            setProducts(data);
        } catch (error) {
            console.error("Failed to fetch products", error);
        }
    };

    return (
        <div className="glass-card overflow-hidden">
            <div className="px-6 py-5 border-b border-[rgba(255,255,255,0.06)] flex items-center justify-between">
                <h3 className="text-white text-base font-semibold">Inventory Level</h3>
                <button className="text-sm text-[#79E19B] font-medium hover:underline">View all &gt;</button>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-300">
                    <thead className="bg-[#1C1C1C] border-b border-[rgba(255,255,255,0.06)] text-slate-400 font-medium">
                        <tr>
                            <th className="px-6 py-4">ID</th>
                            <th className="px-6 py-4">Product</th>
                            <th className="px-6 py-4">Category</th>
                            <th className="px-6 py-4">Price</th>
                            <th className="px-6 py-4">Stock</th>
                            <th className="px-6 py-4 text-right">Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[rgba(255,255,255,0.02)]">
                        {products.map((product) => {
                            const isLowStock = product.stock_level <= product.min_stock_level;
                            return (
                                <tr key={product.id} className="glass-card-hover cursor-pointer">
                                    <td className="px-6 py-4 font-mono text-slate-500">#{product.id}</td>
                                    <td className="px-6 py-4 font-medium text-white">{product.name}</td>
                                    <td className="px-6 py-4">
                                        <span className="px-3 py-1 bg-[rgba(255,255,255,0.04)] rounded-full text-xs border border-[rgba(255,255,255,0.06)]">
                                            {product.category}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">${product.price}</td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-2">
                                            <span className={isLowStock ? "text-red-400 font-bold" : "text-[#79E19B] font-semibold"}>
                                                {product.stock_level}
                                            </span>
                                            <span className="text-xs text-slate-500">/ {product.min_stock_level}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex justify-end">
                                            {isLowStock ? (
                                                <div className="flex items-center gap-1.5 text-red-400 text-[11px] font-bold uppercase tracking-wider bg-red-400/10 px-2.5 py-1 rounded-md">
                                                    <AlertCircle size={13} /> Low
                                                </div>
                                            ) : (
                                                <div className="flex items-center gap-1.5 text-[#79E19B] text-[11px] font-bold uppercase tracking-wider bg-[#79E19B]/10 px-2.5 py-1 rounded-md">
                                                    <CheckCircle size={13} /> OK
                                                </div>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
