import React, { useState } from 'react';
import { LayoutDashboard, Video, ClipboardList, TruckIcon, MapPin, Package, LucideIcon } from 'lucide-react';
import { IntroCard } from './IntroCard';

interface CardInfo {
    title: string;
    description: string;
    Icon: LucideIcon;
}

const cards: CardInfo[] = [
    {
        title: 'Dashboard',
        description: 'Overview of inventory, alerts and key metrics.',
        Icon: LayoutDashboard,
    },
    {
        title: 'Live Camera',
        description: 'View live camera feed and capture images.',
        Icon: Video,
    },
    {
        title: 'Inventory Check',
        description: 'Check stock levels and manage products.',
        Icon: ClipboardList,
    },
    {
        title: 'Inbound Tracking',
        description: 'Track incoming shipments and arrivals.',
        Icon: TruckIcon,
    },
    {
        title: 'Locations',
        description: 'Manage warehouse locations and map.',
        Icon: MapPin,
    },
    {
        title: 'Put Away',
        description: 'Assign items to storage locations.',
        Icon: Package,
    },
];

interface IntroOverlayProps {
    onClose: () => void;
}

export default function IntroOverlay({ onClose }: IntroOverlayProps) {
    const [index, setIndex] = useState(0);
    const isLast = index === cards.length - 1;

    const next = () => {
        if (!isLast) setIndex(index + 1);
    };
    const prev = () => {
        if (index > 0) setIndex(index - 1);
    };

    const { title, description, Icon } = cards[index];

    return (
        <div className="intro-overlay">
            <div className="flex flex-col items-center animate-fadein">
                <IntroCard title={title} description={description} Icon={Icon} />
                <div className="flex gap-4 mt-8">
                    {index > 0 && (
                        <button className="btn-ghost !rounded-[12px] px-6 py-2.5" onClick={prev}>
                            Prev
                        </button>
                    )}
                    {!isLast ? (
                        <button className="btn-accent !rounded-[12px] px-6 py-2.5" onClick={next}>
                            Next
                        </button>
                    ) : (
                        <button className="btn-accent !rounded-[12px] px-8 py-2.5 shadow-[0_4px_16px_rgba(121,225,155,0.25)]" onClick={onClose}>
                            Got it!
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
