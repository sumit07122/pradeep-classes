import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { GraduationCap, Menu, X, Phone, Mail, Facebook, Instagram, Youtube, MapPin, Sun, Moon, Languages, Bell, PlayCircle, ExternalLink, Laptop, Download, Smartphone, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CONTACTS, TRANSLATIONS, PORTAL_URL, ERP_NOTICES_ENDPOINT } from '../constants';
import { useApp } from '../context/AppContext';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

export default function Header() {
  const { language, setLanguage, theme, toggleTheme } = useApp();
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const { isInstalled, isIOS, showInstallGuide, setShowInstallGuide, triggerInstall } = usePWAInstall();
  const location = useLocation();
  const t = TRANSLATIONS[language];

  const [announcement, setAnnouncement] = useState({ text: '', link: '', active: false });

  useEffect(() => {
    const fetchAnnouncement = async () => {
      try {
        let loadedFromFirestore = false;
        const docRef = doc(db, 'settings', 'general');
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          const data = snap.data();
          if (data.announcementActive) {
            setAnnouncement({
              text: data.announcementText || '',
              link: data.announcementLink || '',
              active: data.announcementActive
            });
            loadedFromFirestore = true;
          }
        }
        if (!loadedFromFirestore) {
          const res = await fetch(ERP_NOTICES_ENDPOINT);
          if (res.ok) {
            const payload = await res.json();
            const topNotice = Array.isArray(payload?.notices)
              ? payload.notices.find((n: any) => n.is_pinned || n.priority === 'urgent') || payload.notices[0]
              : null;
            if (topNotice?.title) {
              setAnnouncement({
                text: topNotice.title,
                link: '/contact',
                active: true,
              });
            }
          }
        }
      } catch (error) {
        console.error("Could not load announcement", error);
      }
    };
    fetchAnnouncement();
  }, []);

  const navItems = [
    { name: t.courses, path: '/courses' },
    { name: t.results, path: '/results' },
    { name: t.faculty, path: '/faculty' },
    { name: t.gallery, path: '/gallery' },
    { name: t.blog, path: '/blog' },
    { name: t.resources, path: '/resources' },
    { name: t.contactUs, path: '/contact' }
  ];

  return (
    <header className="sticky top-0 z-50">
      {/* Exam Notification Ticker */}
      <AnimatePresence>
        {announcement.active && announcement.text && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-brand-secondary text-brand-primary py-2.5 overflow-hidden relative border-b border-brand-primary/10 shadow-sm"
          >
            <div className="max-w-7xl mx-auto px-4 flex items-center justify-between gap-4">
              <div className="flex-1 overflow-hidden">
                <motion.div 
                  className="whitespace-nowrap flex items-center gap-8"
                  animate={{ x: ["0%", "-50%"] }}
                  transition={{ 
                    duration: 20, 
                    repeat: Infinity, 
                    ease: "linear" 
                  }}
                >
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="flex items-center gap-3 text-xs font-black uppercase tracking-widest shrink-0">
                      <span className="flex items-center justify-center w-6 h-6 bg-brand-primary text-brand-secondary rounded-full">
                        <Bell size={12} className="animate-pulse" />
                      </span>
                      <span>{announcement.text}</span>
                    </div>
                  ))}
                </motion.div>
              </div>
              
              <Link 
                to={announcement.link || "/contact"} 
                className="shrink-0 bg-brand-primary text-white px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest hover:bg-brand-accent hover:scale-105 transition-all shadow-lg shadow-brand-primary/20 flex items-center gap-2 group whitespace-nowrap"
              >
                Enroll Now
                <motion.span
                  animate={{ x: [0, 4, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                >
                  <PlayCircle size={12} />
                </motion.span>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Bar */}
      <div className="bg-slate-50 text-slate-600 py-2 px-4 md:px-8 flex flex-col md:flex-row justify-between items-center text-xs gap-4 border-b border-slate-100">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1 hover:text-brand-primary transition-colors cursor-default">
            <Phone size={14} className="text-brand-primary" />
            <span>{CONTACTS.phone1}</span>
          </div>
          <div className="hidden sm:flex items-center gap-1 hover:text-brand-primary transition-colors cursor-default">
            <Mail size={14} className="text-brand-primary" />
            <span>{CONTACTS.email}</span>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          <a
            href={`${PORTAL_URL}/login`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1 bg-brand-primary text-white hover:bg-brand-secondary rounded-full font-bold transition-all shadow-sm text-[11px] group"
            title="Pradeep Classes Student & Teacher Portal"
          >
            <GraduationCap size={13} className="text-brand-secondary group-hover:text-white transition-colors" />
            <span>Student Portal</span>
            <ExternalLink size={10} className="opacity-80" />
          </a>

          {!isInstalled ? (
            <button
              type="button"
              onClick={triggerInstall}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-brand-secondary/15 text-brand-primary hover:bg-brand-secondary hover:text-white border border-brand-secondary/30 rounded-full font-bold transition-all shadow-sm text-[11px]"
              title="Install Pradeep Classes App on your phone or desktop"
            >
              <Download size={12} />
              <span>Install App</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full font-bold text-[11px]">
              <CheckCircle2 size={12} />
              <span>App Ready</span>
            </span>
          )}

          <div className="flex items-center gap-2 bg-slate-200/50 p-1 rounded-lg">
            <button 
              onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
              className="flex items-center gap-1 px-2 py-1 hover:bg-slate-200 rounded transition-colors font-bold uppercase tracking-tighter text-brand-primary"
              id="lang-toggle"
            >
              <Languages size={14} className="text-brand-primary" />
              {language === 'en' ? 'हिन्दी' : 'English'}
            </button>
          </div>

          <div className="flex items-center gap-3 border-l border-slate-200 pl-4 text-brand-primary">
            <a href={CONTACTS.socials.facebook} target="_blank" rel="noreferrer" className="hover:text-brand-accent transition-colors"><Facebook size={14} /></a>
            <a href={CONTACTS.socials.instagram} target="_blank" rel="noreferrer" className="hover:text-brand-accent transition-colors"><Instagram size={14} /></a>
            <a href={CONTACTS.socials.youtube} target="_blank" rel="noreferrer" className="hover:text-brand-accent transition-colors"><Youtube size={14} /></a>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-100 shadow-sm transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-4 flex justify-between items-center">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-12 h-12 overflow-hidden bg-brand-secondary rounded-xl flex items-center justify-center text-brand-primary shadow-lg group-hover:scale-110 transition-transform">
              <img src="https://lh3.googleusercontent.com/d/1-hFy2Dri6g1hYLcNGr0I6dmdg7m1lpG-" alt="Pradeep Classes Logo" className="w-full h-full object-cover" onError={(e) => {
                const target = e.currentTarget;
                target.style.display = 'none';
                if (target.nextElementSibling) {
                  (target.nextElementSibling as HTMLElement).style.display = 'block';
                }
              }} />
              <GraduationCap size={28} className="hidden" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-bold tracking-tight text-brand-primary leading-tight">PRADEEP CLASSES</h1>
              <p className="text-[10px] md:text-xs font-semibold text-brand-accent tracking-[0.2em] uppercase">Your Dreams Need A Direction</p>
            </div>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-8 font-medium text-slate-600">
            {navItems.map((item) => (
              <Link 
                key={item.name} 
                to={item.path} 
                className={`hover:text-brand-primary transition-colors relative group ${location.pathname === item.path ? 'text-brand-primary' : ''}`}
              >
                {item.name}
                <span className={`absolute -bottom-1 left-0 h-0.5 bg-brand-secondary transition-all group-hover:w-full ${location.pathname === item.path ? 'w-full' : 'w-0'}`}></span>
              </Link>
            ))}

            <a 
              href={`${PORTAL_URL}/login`}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-primary bg-brand-secondary/15 hover:bg-brand-secondary hover:text-white px-3.5 py-2 rounded-full border border-brand-secondary/30 transition-all hover:scale-105 shadow-sm"
              title="Student, Faculty & Admin Login at app.pradeepclasses.in"
            >
              <Laptop size={14} className="text-brand-secondary group-hover:text-white" />
              <span>Portal Login</span>
              <ExternalLink size={11} className="opacity-70" />
            </a>

            <Link to="/contact" className="bg-brand-primary text-white px-6 py-2.5 rounded-full text-sm font-semibold hover:bg-brand-primary/90 hover:scale-105 active:scale-95 transition-all shadow-md shadow-brand-primary/20">
              {t.admission}
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button 
            className="md:hidden text-slate-600"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>

        {/* Mobile Nav */}
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden bg-white border-t border-slate-100 overflow-hidden"
            >
              <div className="flex flex-col gap-4 p-4">
                {navItems.map((item) => (
                  <Link 
                    key={item.name} 
                    to={item.path}
                    className={`text-lg font-medium transition-colors ${location.pathname === item.path ? 'text-brand-primary' : 'text-slate-700'}`}
                    onClick={() => setIsMenuOpen(false)}
                  >
                    {item.name}
                  </Link>
                ))}
                
                <a 
                  href={PORTAL_URL} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="w-full flex items-center justify-center gap-2 bg-brand-secondary text-brand-primary py-3 rounded-xl font-bold shadow-sm hover:brightness-105 transition-all"
                  onClick={() => setIsMenuOpen(false)}
                >
                  <GraduationCap size={18} />
                  <span>Student & Teacher Portal</span>
                  <ExternalLink size={14} />
                </a>

                {!isInstalled && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMenuOpen(false);
                      triggerInstall();
                    }}
                    className="w-full flex items-center justify-center gap-2 bg-slate-100 text-brand-primary border border-slate-200 py-3 rounded-xl font-bold hover:bg-slate-200/70 transition-all"
                  >
                    <Download size={17} />
                    <span>Install App</span>
                  </button>
                )}

                <Link to="/contact" className="w-full block text-center bg-brand-primary text-white py-3 rounded-xl font-bold" onClick={() => setIsMenuOpen(false)}>
                  {t.admission}
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      {/* Install App Instructions Modal */}
      <AnimatePresence>
        {showInstallGuide && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowInstallGuide(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-brand-primary text-brand-secondary flex items-center justify-center">
                    <Smartphone size={20} />
                  </div>
                  <div>
                    <h3 className="font-black text-brand-primary text-base">Install Pradeep Classes App</h3>
                    <p className="text-xs text-slate-500">Quick access from your home screen</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowInstallGuide(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                >
                  <X size={18} />
                </button>
              </div>

              {isIOS ? (
                <ol className="space-y-2.5 text-sm text-slate-600 bg-slate-50 p-4 rounded-2xl border border-slate-100 list-decimal list-inside">
                  <li>Tap the <strong>Share</strong> icon in Safari&apos;s bottom bar.</li>
                  <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                  <li>Tap <strong>Add</strong> in the top-right corner.</li>
                </ol>
              ) : (
                <ol className="space-y-2.5 text-sm text-slate-600 bg-slate-50 p-4 rounded-2xl border border-slate-100 list-decimal list-inside">
                  <li>Open the browser menu (<strong>⋮</strong> in Chrome or Edge).</li>
                  <li>Select <strong>Install Pradeep Classes</strong> or <strong>Add to Home screen</strong>.</li>
                  <li>You can also install the <strong>Student Portal App</strong> directly after opening it.</li>
                </ol>
              )}

              <div className="flex gap-3 pt-1">
                <a
                  href={`${PORTAL_URL}/login`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 bg-brand-primary text-white py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-brand-primary/90 transition-all"
                >
                  <span>Open Student Portal</span>
                  <ExternalLink size={13} />
                </a>
                <button
                  type="button"
                  onClick={() => setShowInstallGuide(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-all"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
