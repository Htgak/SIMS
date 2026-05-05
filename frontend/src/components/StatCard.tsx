import { LucideIcon } from 'lucide-react';
import { cn } from '../lib/utils';

interface StatCardProps {
    title: string;
    value: string | number;
    icon: LucideIcon;
    trend?: string;
    className?: string;
}

export function StatCard({ title, value, icon: Icon, trend, className }: StatCardProps) {
    return (
        <div className={cn("glass-card p-6 flex flex-col justify-between", className)}>
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-slate-400 text-sm font-medium">{title}</h3>
                <div className="p-2 bg-[rgba(121,225,155,0.1)] rounded-xl text-[#79E19B]">
                    <Icon size={20} />
                </div>
            </div>
            <div className="flex items-end justify-between mt-auto">
                <div>
                    <span className="text-3xl font-bold text-white">{value}</span>
                </div>
                {trend && (
                    <span className={cn("text-xs font-semibold px-2 py-1 rounded-lg",
                        trend.startsWith('+') ? "bg-[rgba(121,225,155,0.15)] text-[#79E19B]" : "bg-red-500/15 text-red-400"
                    )}>
                        {trend}
                    </span>
                )}
            </div>
        </div>
    );
}
