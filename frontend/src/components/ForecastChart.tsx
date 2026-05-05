import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';

interface ForecastChartProps {
    data: any[];
}

export function ForecastChart({ data }: ForecastChartProps) {
    // Expect data to be array of { date: 'Mon', sales: 120 }
    return (
        <div className="glass-card p-6 h-[300px] flex flex-col items-stretch">
            <div className="flex justify-between items-center mb-6">
                <h3 className="text-white text-base font-semibold">Demand Forecast</h3>
                <select className="bg-[rgba(255,255,255,0.05)] border border-[rgba(255,255,255,0.1)] text-slate-300 text-sm rounded-lg px-2 py-1 outline-none">
                    <option>This week</option>
                    <option>This month</option>
                </select>
            </div>
            <div className="flex-1 w-full min-h-0">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                        <defs>
                            <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#79E19B" stopOpacity={0.25} />
                                <stop offset="95%" stopColor="#79E19B" stopOpacity={0} />
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                        <XAxis dataKey="date" stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} dy={10} />
                        <YAxis stroke="#71717A" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}`} />
                        <Tooltip
                            contentStyle={{ backgroundColor: '#222', borderColor: 'rgba(255,255,255,0.1)', color: '#fff', borderRadius: '8px' }}
                            itemStyle={{ color: '#79E19B', fontWeight: 600 }}
                        />
                        <Area type="monotone" dataKey="sales" stroke="#79E19B" strokeWidth={3} fillOpacity={1} fill="url(#colorSales)" />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>
    );
}
