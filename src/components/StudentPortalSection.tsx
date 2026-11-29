import React from 'react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { 
  GraduationCap, 
  Laptop, 
  CheckCircle2, 
  BarChart3, 
  FileText, 
  ShieldCheck, 
  ExternalLink, 
  Sparkles, 
  Clock, 
  ArrowRight, 
  Lock, 
  Trophy, 
  Users,
  Award,
  BookOpen
} from 'lucide-react';
import { PORTAL_URL } from '../constants';

export default function StudentPortalSection() {
  const portalFeatures = [
    {
      icon: Trophy,
      title: 'Online Mock Tests & Test Series',
      description: 'Timed full-length practice tests matching actual Navodaya (JNVST), Sainik School (AISSEE), and Board exam patterns with instant scorecards.',
      badge: 'Real Exam Pattern',
      color: 'bg-amber-500/10 text-amber-600 border-amber-200'
    },
    {
      icon: BarChart3,
      title: 'Real-Time Rank & Performance Analytics',
      description: 'Track subject-wise strengths, speed, accuracy, and overall batch rank. Detailed insights help students focus on weak areas before exam day.',
      badge: 'Live Analytics',
      color: 'bg-blue-500/10 text-blue-600 border-blue-200'
    },
    {
      icon: FileText,
      title: '24/7 Digital Notes & Solved Papers',
      description: 'Instant download access to Pradeep Sir’s curated revision notes, previous 10-year question papers with solutions, and formula cheat-sheets.',
      badge: 'Unlimited Access',
      color: 'bg-emerald-500/10 text-emerald-600 border-emerald-200'
    },
    {
      icon: Users,
      title: 'Parent Transparency & Attendance Updates',
      description: 'Parents can monitor daily lecture attendance, test performances, assignments, and institute notices with complete peace of mind.',
      badge: 'Parent Portal',
      color: 'bg-purple-500/10 text-purple-600 border-purple-200'
    }
  ];

  return (
    <section className="py-20 md:py-28 bg-gradient-to-b from-slate-50 via-white to-slate-50 relative overflow-hidden border-y border-slate-200/80">
      {/* Background Decorative Glows */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-brand-secondary/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-0 left-10 w-96 h-96 bg-brand-primary/10 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 relative z-10">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-primary/10 text-brand-primary border border-brand-primary/20 text-xs font-black uppercase tracking-wider shadow-sm"
          >
            <Sparkles size={14} className="text-brand-secondary animate-pulse" />
            <span>Digital Learning Advantage</span>
            <span className="w-1.5 h-1.5 rounded-full bg-brand-secondary"></span>
            <span className="text-brand-secondary font-mono lowercase">app.pradeepclasses.in</span>
          </motion.div>

          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="text-3xl md:text-5xl font-black text-brand-primary heading-serif italic leading-tight"
          >
            Empower Your Learning With The <br className="hidden sm:inline" />
            <span className="text-brand-secondary">Pradeep Classes Student Portal</span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="text-base md:text-lg text-slate-600 leading-relaxed font-medium"
          >
            Every enrolled student at Pradeep Classes gets premium access to our digital learning & test portal. 
            Designed to bridge classroom coaching with 24/7 self-study, doubt-solving, and performance tracking.
          </motion.p>
        </div>

        {/* Feature Grid & Interactive Simulated Preview */}
        <div className="grid lg:grid-cols-12 gap-10 items-center mb-16">
          
          {/* Left Feature Cards (7 columns) */}
          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-5">
            {portalFeatures.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 25 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.1 }}
                  className="bg-white p-6 rounded-3xl border border-slate-200/90 hover:border-brand-secondary/40 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between group"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="w-12 h-12 rounded-2xl bg-brand-primary/5 group-hover:bg-brand-primary text-brand-primary group-hover:text-white flex items-center justify-center transition-colors duration-300 shadow-sm">
                        <Icon size={24} />
                      </div>
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${feat.color}`}>
                        {feat.badge}
                      </span>
                    </div>
                    <h3 className="text-lg font-black text-slate-800 group-hover:text-brand-primary transition-colors">
                      {feat.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {feat.description}
                    </p>
                  </div>
                  <div className="pt-4 mt-4 border-t border-slate-100 flex items-center gap-2 text-xs font-bold text-brand-primary group-hover:text-brand-secondary transition-colors">
                    <CheckCircle2 size={15} className="text-emerald-500" />
                    <span>Included with enrollment</span>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Right Simulated Dashboard Preview Card (5 columns) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: 0.2 }}
            className="lg:col-span-5 bg-slate-900 rounded-[2.5rem] p-6 text-white shadow-2xl border-4 border-slate-800 relative overflow-hidden"
          >
            {/* Ambient Card Background */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-brand-secondary/20 rounded-full blur-3xl pointer-events-none"></div>
            <div className="absolute bottom-0 left-0 w-48 h-48 bg-brand-primary/40 rounded-full blur-3xl pointer-events-none"></div>

            {/* Simulated Browser Address Header */}
            <div className="bg-slate-800/80 backdrop-blur-md rounded-2xl px-4 py-2.5 flex items-center justify-between mb-6 border border-slate-700/80 text-xs">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
              </div>
              <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-300 bg-slate-900/80 px-3 py-1 rounded-lg border border-slate-700">
                <Lock size={11} className="text-emerald-400" />
                <span className="text-white font-semibold">https://app.pradeepclasses.in</span>
              </div>
              <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider">Live</span>
            </div>

            {/* Student Profile Overview in Mockup */}
            <div className="bg-slate-800/50 rounded-2xl p-4 mb-5 border border-slate-700/60 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-brand-secondary to-amber-400 flex items-center justify-center text-slate-950 font-black text-lg shadow-md">
                  P
                </div>
                <div>
                  <h4 className="font-bold text-sm text-white">Student Dashboard</h4>
                  <p className="text-xs text-slate-400">Navodaya / Sainik / Board Batch</p>
                </div>
              </div>
              <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase rounded-lg border border-emerald-500/30">
                Active Student
              </span>
            </div>

            {/* Simulated Live Analytics Metrics */}
            <div className="grid grid-cols-2 gap-3 mb-5">
              <div className="bg-slate-800/60 rounded-xl p-3.5 border border-slate-700/50">
                <p className="text-[11px] text-slate-400 uppercase font-bold tracking-wider mb-1">Batch Rank</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-amber-400">#01</span>
                  <span className="text-[10px] text-emerald-400 font-bold">Top 1%</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">Mathura Center Leaderboard</p>
              </div>

              <div className="bg-slate-800/60 rounded-xl p-3.5 border border-slate-700/50">
                <p className="text-[11px] text-slate-400 uppercase font-bold tracking-wider mb-1">Attendance</p>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-black text-emerald-400">98.5%</span>
                  <span className="text-[10px] text-slate-400">Consistent</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1">Verified Classroom Logs</p>
              </div>
            </div>

            {/* Upcoming Mock Exam Card */}
            <div className="bg-gradient-to-r from-brand-primary/60 to-brand-primary/30 rounded-2xl p-4 border border-blue-400/20 mb-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-brand-secondary uppercase tracking-wider flex items-center gap-1.5">
                  <Clock size={13} />
                  Next Online Mock
                </span>
                <span className="text-[10px] bg-white/10 px-2 py-0.5 rounded text-white font-medium">100 Marks</span>
              </div>
              <p className="text-sm font-bold text-white mb-1">JNVST & Sainik All-India Mock 04</p>
              <p className="text-xs text-slate-300">Covers Mathematics, Reasoning & General Science</p>
            </div>

            {/* Direct Login CTA Inside Mockup */}
            <div className="space-y-3">
              <a
                href={PORTAL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-brand-secondary hover:bg-amber-500 text-slate-950 font-black py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg hover:shadow-brand-secondary/20 group"
              >
                <span>Launch Student Portal</span>
                <ExternalLink size={16} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </a>
              <p className="text-center text-[11px] text-slate-400">
                Accessible on Mobile, Tablet & Desktop at <strong className="text-slate-200">app.pradeepclasses.in</strong>
              </p>
            </div>

          </motion.div>
        </div>

        {/* Action Callout Banner */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="bg-brand-primary text-white rounded-[2.5rem] p-8 md:p-12 shadow-xl border-4 border-brand-secondary/30 flex flex-col md:flex-row items-center justify-between gap-8"
        >
          <div className="space-y-2 text-center md:text-left max-w-xl">
            <span className="text-xs font-black uppercase tracking-widest text-brand-secondary bg-white/10 px-3 py-1 rounded-full inline-block mb-1">
              Admission Benefit
            </span>
            <h3 className="text-2xl md:text-3xl font-black heading-serif italic">
              Want Access to the Pradeep Classes Portal?
            </h3>
            <p className="text-slate-200 text-sm md:text-base leading-relaxed">
              Enroll for Class 1st to 12th, Navodaya, Sainik School, or IIT/NEET Foundation batches to receive your official login credentials.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto shrink-0">
            <a
              href={PORTAL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto bg-brand-secondary hover:brightness-110 text-brand-primary font-black px-6 py-3.5 rounded-2xl text-sm transition-all shadow-lg flex items-center justify-center gap-2"
            >
              <Laptop size={16} />
              <span>Student / Teacher Login</span>
              <ExternalLink size={14} />
            </a>
            
            <Link
              to="/contact"
              className="w-full sm:w-auto bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold px-6 py-3.5 rounded-2xl text-sm transition-all flex items-center justify-center gap-2 text-center"
            >
              <span>Enroll For Batch</span>
              <ArrowRight size={16} />
            </Link>
          </div>
        </motion.div>

      </div>
    </section>
  );
}
