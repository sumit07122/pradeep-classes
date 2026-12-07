import React from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, GraduationCap, Trophy, Users, Laptop, ExternalLink } from 'lucide-react';
import { PORTAL_URL } from '../constants';

export default function QuickLinks() {
  const links = [
    { name: 'Navodaya Prep', path: '/courses?type=navodaya', icon: BookOpen },
    { name: 'Sainik School', path: '/courses?type=sainik', icon: GraduationCap },
    { name: 'IIT/NEET Foundation', path: '/courses?type=foundation', icon: Trophy },
    { name: 'Faculty Team', path: '/faculty', icon: Users },
  ];

  return (
    <div className="bg-white py-8 border-t border-slate-100">
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <Link
                key={link.name}
                to={link.path}
                className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:border-brand-secondary transition-all hover:shadow-lg group"
              >
                <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-brand-primary group-hover:text-brand-secondary shrink-0">
                  <Icon size={20} />
                </div>
                <span className="font-bold text-slate-800 text-sm group-hover:text-brand-primary">{link.name}</span>
              </Link>
            );
          })}
          <a
            href={`${PORTAL_URL}/login`}
            target="_blank"
            rel="noopener noreferrer"
            className="col-span-2 md:col-span-1 flex items-center justify-between gap-3 p-4 bg-brand-primary/5 rounded-2xl border border-brand-secondary/40 hover:border-brand-secondary transition-all hover:shadow-lg group"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-primary text-brand-secondary flex items-center justify-center shrink-0">
                <Laptop size={20} />
              </div>
              <div>
                <span className="font-bold text-brand-primary text-sm block leading-tight">Student Portal</span>
                <span className="text-[11px] font-semibold text-slate-500">Learn &amp; Practice</span>
              </div>
            </div>
            <ExternalLink size={14} className="text-brand-primary/60 group-hover:text-brand-primary shrink-0" />
          </a>
        </div>
      </div>
    </div>
  );
}
