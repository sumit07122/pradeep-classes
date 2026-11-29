import React from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, Facebook, Instagram, Youtube, Phone, Mail, MapPin, ExternalLink } from 'lucide-react';
import { motion } from 'motion/react';
import { CONTACTS, TRANSLATIONS, PORTAL_URL } from '../constants';
import { useApp } from '../context/AppContext';

export default function Footer() {
  const { language } = useApp();
  const t = TRANSLATIONS[language];

  return (
    <motion.footer 
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true }}
      className="bg-slate-50 border-t border-slate-200 py-16 px-4 md:px-8 mt-auto transition-colors duration-300"
    >
      <div className="max-w-7xl mx-auto">
        <div className="grid md:grid-cols-4 gap-12 border-b border-slate-200 pb-12">
          <div className="space-y-4 md:col-span-2">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-brand-primary rounded-xl flex items-center justify-center text-brand-secondary">
                <GraduationCap size={24} />
              </div>
              <h2 className="text-xl font-bold tracking-tight text-brand-primary uppercase">PRADEEP CLASSES</h2>
            </div>
            <p className="text-slate-500 text-sm leading-relaxed max-w-sm">
              Empowering students through quality education and dedicated mentorship. Join us at your nearest coaching center for a brighter future.
            </p>
            <div className="flex gap-4 items-center">
              <a href={CONTACTS.socials.facebook} target="_blank" rel="noreferrer" className="w-8 h-8 rounded-full bg-brand-primary/5 flex items-center justify-center text-brand-primary hover:bg-brand-primary hover:text-white transition-all"><Facebook size={16} /></a>
              <a href={CONTACTS.socials.instagram} target="_blank" rel="noreferrer" className="w-8 h-8 rounded-full bg-brand-primary/5 flex items-center justify-center text-brand-primary hover:bg-brand-primary hover:text-white transition-all"><Instagram size={16} /></a>
              <a href={CONTACTS.socials.youtube} target="_blank" rel="noreferrer" className="w-8 h-8 rounded-full bg-brand-primary/5 flex items-center justify-center text-brand-primary hover:bg-brand-primary hover:text-white transition-all"><Youtube size={16} /></a>
            </div>
          </div>
          
          <div className="space-y-4">
            <h3 className="font-bold text-brand-primary uppercase tracking-wider text-sm">Quick Links</h3>
            <ul className="space-y-1">
              {[
                { label: t.home, path: '/' },
                { label: t.courses, path: '/courses' },
                { label: t.results, path: '/results' },
                { label: t.faculty, path: '/faculty' },
                { label: t.gallery, path: '/gallery' },
                { label: t.blog, path: '/blog' },
                { label: t.resources, path: '/resources' },
                { label: t.contactUs, path: '/contact' }
              ].map((item) => (
                <li key={item.path}>
                  <Link to={item.path} className="text-slate-500 hover:text-brand-primary text-sm transition-all flex items-center gap-2 group/link py-1.5 px-3 -ml-3 rounded-xl hover:bg-white hover:shadow-sm relative z-10">
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-secondary/30 group-hover/link:bg-brand-secondary transition-colors shrink-0"></span>
                    <span className="font-semibold">{item.label}</span>
                  </Link>
                </li>
              ))}
              <li key="student-portal">
                <a 
                  href={PORTAL_URL} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="text-brand-secondary hover:text-brand-primary text-sm transition-all flex items-center gap-2 group/link py-1.5 px-3 -ml-3 rounded-xl hover:bg-white hover:shadow-sm relative z-10 font-bold"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-secondary group-hover/link:bg-brand-primary transition-colors shrink-0"></span>
                  <span>Student Portal (app.pradeepclasses.in)</span>
                  <ExternalLink size={12} className="opacity-70" />
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="font-bold text-brand-primary uppercase tracking-wider text-sm">Contact Us</h3>
            <ul className="space-y-3">
              <li className="flex items-start gap-2 text-sm text-slate-500">
                <MapPin size={18} className="text-brand-accent shrink-0" />
                <span>Narsi Vihar, Transport Nagar, Sonkh Road, Mathura</span>
              </li>
              <li className="flex items-center gap-2 text-sm text-slate-500">
                <Phone size={18} className="text-brand-accent shrink-0" />
                <span>{CONTACTS.phone1}</span>
              </li>
              <li className="flex items-center gap-2 text-sm text-slate-500 text-xs">
                <Mail size={18} className="text-brand-accent shrink-0" />
                <span>{CONTACTS.email}</span>
              </li>
            </ul>
          </div>
        </div>
        
        <div className="pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-xs font-medium text-slate-400 text-center md:text-left">
          <p className="flex items-center justify-center md:justify-start flex-wrap gap-1">
            © {new Date().getFullYear()} Pradeep Classes. All rights reserved. | Developed by{' '}
            <span className="text-brand-primary font-bold ml-1">Shrikant Thakur</span>
            <span className="flex items-center gap-3 ml-3">
              <a href="mailto:sumitdevthakur@gmail.com" title="Email Developer" className="text-brand-primary hover:text-brand-accent transition-colors">
                <Mail size={16} />
              </a>
              <a href="https://instagram.com/who_sumitt" target="_blank" rel="noopener noreferrer" title="Instagram" className="text-brand-primary hover:text-brand-accent transition-colors">
                <Instagram size={16} />
              </a>
            </span>
          </p>
          <div className="flex flex-wrap justify-center md:justify-end items-center gap-x-5 gap-y-2">
            <a href={PORTAL_URL} target="_blank" rel="noopener noreferrer" className="text-brand-primary hover:text-brand-accent transition-colors font-bold flex items-center gap-1">
              <span>Student Portal</span>
              <ExternalLink size={11} />
            </a>
            <a href={PORTAL_URL} target="_blank" rel="noopener noreferrer" className="hover:text-brand-primary transition-colors flex items-center gap-1">
              <span>Teacher Portal</span>
              <ExternalLink size={11} />
            </a>
            <a href={PORTAL_URL} target="_blank" rel="noopener noreferrer" className="hover:text-brand-primary transition-colors flex items-center gap-1">
              <span>Staff Login</span>
              <ExternalLink size={11} />
            </a>
            <Link to="/admin/login" className="hover:text-brand-primary transition-colors">Admin Login</Link>
            <a href="#" className="hover:text-brand-primary transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-brand-primary transition-colors">Terms of Service</a>
          </div>
        </div>
      </div>
    </motion.footer>
  );
}
