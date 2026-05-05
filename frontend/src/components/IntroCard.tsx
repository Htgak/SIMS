import React from 'react';
import { LucideIcon } from 'lucide-react';

interface IntroCardProps {
    title: string;
    description: string;
    Icon: LucideIcon;
}

export const IntroCard: React.FC<IntroCardProps> = ({ title, description, Icon }) => {
    return (
        <div className="flex flex-col items-center text-center p-8 glass-card max-w-sm mx-auto shadow-2xl">
            <div className="w-16 h-16 bg-[#79E19B] rounded-[20px] flex items-center justify-center mb-6 shadow-[0_4px_16px_rgba(121,225,155,0.3)]">
                <Icon size={32} className="text-[#111]" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-3">{title}</h2>
            <p className="text-slate-300 leading-relaxed font-medium">{description}</p>
        </div>
    );
};
