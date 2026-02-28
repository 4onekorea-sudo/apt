/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  ClipboardList, 
  PlusCircle, 
  LayoutDashboard, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Send, 
  User, 
  Home, 
  Phone,
  MessageSquare,
  Sparkles,
  Search,
  ChevronRight,
  Trash2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { analyzeComplaint, suggestResponse } from './services/geminiService';

type Status = '접수완료' | '처리중' | '처리완료';
type Priority = '높음' | '보통' | '낮음';

interface Complaint {
  id: number;
  category: string;
  title: string;
  description: string;
  resident_name: string;
  unit_number: string;
  contact: string;
  status: Status;
  admin_response: string | null;
  priority: Priority;
  created_at: string;
  updated_at: string;
}

export default function App() {
  const [view, setView] = useState<'resident' | 'admin'>('resident');
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);

  // Form states
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    resident_name: '',
    unit_number: '',
    contact: '',
    category: '기타'
  });

  useEffect(() => {
    fetchComplaints();
  }, []);

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/complaints');
      const data = await res.json();
      setComplaints(data);
    } catch (error) {
      console.error('Failed to fetch complaints:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    try {
      // AI Analysis for category and priority
      const analysis = await analyzeComplaint(formData.description);
      
      const payload = {
        ...formData,
        category: analysis?.category || formData.category,
        priority: analysis?.priority || '보통'
      };

      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setFormData({ title: '', description: '', resident_name: '', unit_number: '', contact: '', category: '기타' });
        fetchComplaints();
        alert('민원이 성공적으로 접수되었습니다.');
      }
    } catch (error) {
      console.error('Submit error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateStatus = async (id: number, status: Status) => {
    try {
      await fetch(`/api/complaints/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      fetchComplaints();
      if (selectedComplaint?.id === id) {
        setSelectedComplaint(prev => prev ? { ...prev, status } : null);
      }
    } catch (error) {
      console.error('Update status error:', error);
    }
  };

  const handleAdminResponse = async (id: number, response: string) => {
    try {
      await fetch(`/api/complaints/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ admin_response: response, status: '처리완료' })
      });
      fetchComplaints();
      setSelectedComplaint(null);
      setAiSuggestion(null);
    } catch (error) {
      console.error('Admin response error:', error);
    }
  };

  const getAiSuggestion = async (complaint: Complaint) => {
    setLoading(true);
    const suggestion = await suggestResponse(complaint);
    setAiSuggestion(suggestion || '');
    setLoading(false);
  };

  const deleteComplaint = async (id: number) => {
    if (!confirm('정말 삭제하시겠습니까?')) return;
    try {
      await fetch(`/api/complaints/${id}`, { method: 'DELETE' });
      fetchComplaints();
      setSelectedComplaint(null);
    } catch (error) {
      console.error('Delete error:', error);
    }
  };

  const getStatusColor = (status: Status) => {
    switch (status) {
      case '접수완료': return 'bg-blue-100 text-blue-700 border-blue-200';
      case '처리중': return 'bg-amber-100 text-amber-700 border-amber-200';
      case '처리완료': return 'bg-emerald-100 text-emerald-700 border-emerald-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getPriorityColor = (priority: Priority) => {
    switch (priority) {
      case '높음': return 'text-rose-600';
      case '보통': return 'text-slate-600';
      case '낮음': return 'text-slate-400';
      default: return 'text-slate-600';
    }
  };

  return (
    <div className="min-h-screen font-sans">
      {/* Navigation */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
              <Home size={24} />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">아파트 민원 관리</h1>
          </div>
          <div className="flex bg-slate-100 p-1 rounded-lg">
            <button 
              onClick={() => setView('resident')}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${view === 'resident' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              입주민용
            </button>
            <button 
              onClick={() => setView('admin')}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${view === 'admin' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              관리소용
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto p-4 md:p-8">
        <AnimatePresence mode="wait">
          {view === 'resident' ? (
            <motion.div 
              key="resident"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid md:grid-cols-5 gap-8"
            >
              <div className="md:col-span-3">
                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 md:p-8">
                  <div className="flex items-center gap-2 mb-6">
                    <PlusCircle className="text-indigo-600" size={24} />
                    <h2 className="text-2xl font-bold text-slate-900">민원 접수하기</h2>
                  </div>
                  
                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                          <User size={14} /> 성함
                        </label>
                        <input 
                          required
                          type="text" 
                          value={formData.resident_name}
                          onChange={e => setFormData({...formData, resident_name: e.target.value})}
                          placeholder="홍길동"
                          className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                          <Home size={14} /> 동/호수
                        </label>
                        <input 
                          required
                          type="text" 
                          value={formData.unit_number}
                          onChange={e => setFormData({...formData, unit_number: e.target.value})}
                          placeholder="101동 101호"
                          className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                        <Phone size={14} /> 연락처
                      </label>
                      <input 
                        required
                        type="tel" 
                        value={formData.contact}
                        onChange={e => setFormData({...formData, contact: e.target.value})}
                        placeholder="010-0000-0000"
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-sm font-semibold text-slate-700">민원 제목</label>
                      <input 
                        required
                        type="text" 
                        value={formData.title}
                        onChange={e => setFormData({...formData, title: e.target.value})}
                        placeholder="민원 내용을 한 줄로 요약해주세요"
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-sm font-semibold text-slate-700">상세 내용</label>
                      <textarea 
                        required
                        rows={5}
                        value={formData.description}
                        onChange={e => setFormData({...formData, description: e.target.value})}
                        placeholder="민원 내용을 자세히 적어주시면 빠른 처리에 도움이 됩니다."
                        className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all resize-none"
                      />
                    </div>

                    <button 
                      disabled={isSubmitting}
                      type="submit"
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl shadow-lg shadow-indigo-100 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <Send size={18} />
                      )}
                      민원 접수하기
                    </button>
                  </form>
                </div>
              </div>

              <div className="md:col-span-2 space-y-6">
                <div className="bg-indigo-50 rounded-2xl p-6 border border-indigo-100">
                  <div className="flex items-center gap-2 mb-3 text-indigo-700">
                    <Sparkles size={20} />
                    <h3 className="font-bold">AI 자동 분석 안내</h3>
                  </div>
                  <p className="text-sm text-indigo-900/70 leading-relaxed">
                    민원을 접수하시면 AI가 내용을 분석하여 적절한 카테고리를 분류하고 긴급도를 판단합니다. 관리사무소에서 더 빠르게 대응할 수 있도록 도와드립니다.
                  </p>
                </div>

                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
                  <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <Clock size={18} className="text-slate-400" /> 최근 접수 현황
                  </h3>
                  <div className="space-y-4">
                    {complaints.slice(0, 3).map(c => (
                      <div key={c.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                        <div className="flex justify-between items-start mb-1">
                          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${getStatusColor(c.status)}`}>
                            {c.status}
                          </span>
                          <span className="text-[10px] text-slate-400">{new Date(c.created_at).toLocaleDateString()}</span>
                        </div>
                        <p className="text-sm font-medium text-slate-800 truncate">{c.title}</p>
                      </div>
                    ))}
                    {complaints.length === 0 && (
                      <p className="text-sm text-slate-400 text-center py-4">접수된 민원이 없습니다.</p>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              key="admin"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <LayoutDashboard className="text-indigo-600" size={24} />
                  <h2 className="text-2xl font-bold text-slate-900">민원 통합 대시보드</h2>
                </div>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input 
                    type="text" 
                    placeholder="민원 검색..."
                    className="pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl w-full md:w-64 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* List */}
                <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                  <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-600">전체 민원 ({complaints.length})</span>
                    <div className="flex gap-2">
                      <select className="text-xs border-none bg-transparent font-medium text-slate-500 outline-none cursor-pointer">
                        <option>전체 상태</option>
                        <option>접수완료</option>
                        <option>처리중</option>
                        <option>처리완료</option>
                      </select>
                    </div>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {complaints.map(c => (
                      <div 
                        key={c.id} 
                        onClick={() => setSelectedComplaint(c)}
                        className={`p-5 hover:bg-slate-50 transition-colors cursor-pointer group ${selectedComplaint?.id === c.id ? 'bg-indigo-50/50' : ''}`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="space-y-1 flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${getStatusColor(c.status)}`}>
                                {c.status}
                              </span>
                              <span className={`text-[10px] font-bold ${getPriorityColor(c.priority)}`}>
                                우선순위: {c.priority}
                              </span>
                              <span className="text-[10px] text-slate-400">• {c.category}</span>
                            </div>
                            <h3 className="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">{c.title}</h3>
                            <p className="text-sm text-slate-500 line-clamp-1">{c.description}</p>
                            <div className="flex items-center gap-3 pt-2 text-[11px] text-slate-400">
                              <span className="flex items-center gap-1"><User size={12} /> {c.resident_name} ({c.unit_number})</span>
                              <span className="flex items-center gap-1"><Clock size={12} /> {new Date(c.created_at).toLocaleString()}</span>
                            </div>
                          </div>
                          <ChevronRight className="text-slate-300 group-hover:text-indigo-400 transition-colors" size={20} />
                        </div>
                      </div>
                    ))}
                    {complaints.length === 0 && (
                      <div className="p-12 text-center">
                        <ClipboardList size={48} className="mx-auto text-slate-200 mb-4" />
                        <p className="text-slate-400 font-medium">관리할 민원이 없습니다.</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Detail Panel */}
                <div className="lg:col-span-1">
                  <AnimatePresence mode="wait">
                    {selectedComplaint ? (
                      <motion.div 
                        key={selectedComplaint.id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sticky top-24"
                      >
                        <div className="flex justify-between items-start mb-6">
                          <h3 className="text-lg font-bold text-slate-900">상세 정보</h3>
                          <button 
                            onClick={() => deleteComplaint(selectedComplaint.id)}
                            className="text-slate-300 hover:text-rose-500 transition-colors"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>

                        <div className="space-y-6">
                          <div className="space-y-4">
                            <div>
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">민원인 정보</label>
                              <div className="mt-1 p-3 bg-slate-50 rounded-xl border border-slate-100">
                                <p className="text-sm font-bold text-slate-800">{selectedComplaint.resident_name}</p>
                                <p className="text-xs text-slate-500">{selectedComplaint.unit_number} | {selectedComplaint.contact}</p>
                              </div>
                            </div>

                            <div>
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">민원 내용</label>
                              <div className="mt-1">
                                <h4 className="font-bold text-slate-900 mb-1">{selectedComplaint.title}</h4>
                                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">{selectedComplaint.description}</p>
                              </div>
                            </div>

                            <div>
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">처리 상태 변경</label>
                              <div className="mt-2 flex gap-2">
                                {(['접수완료', '처리중', '처리완료'] as Status[]).map(s => (
                                  <button
                                    key={s}
                                    onClick={() => updateStatus(selectedComplaint.id, s)}
                                    className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold border transition-all ${selectedComplaint.status === s ? getStatusColor(s) : 'bg-white text-slate-400 border-slate-200 hover:border-slate-300'}`}
                                  >
                                    {s}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>

                          <div className="pt-6 border-t border-slate-100">
                            <div className="flex items-center justify-between mb-3">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">관리소 답변</label>
                              <button 
                                onClick={() => getAiSuggestion(selectedComplaint)}
                                disabled={loading}
                                className="text-[10px] font-bold text-indigo-600 flex items-center gap-1 hover:text-indigo-700 disabled:opacity-50"
                              >
                                <Sparkles size={12} /> AI 답변 추천
                              </button>
                            </div>
                            
                            {aiSuggestion && (
                              <div className="mb-4 p-3 bg-indigo-50 rounded-xl border border-indigo-100 text-xs text-indigo-900/80 leading-relaxed relative">
                                <button 
                                  onClick={() => setAiSuggestion(null)}
                                  className="absolute top-2 right-2 text-indigo-300 hover:text-indigo-500"
                                >
                                  ×
                                </button>
                                <p className="font-bold text-indigo-700 mb-1 flex items-center gap-1">
                                  <Sparkles size={10} /> AI 추천 답변:
                                </p>
                                {aiSuggestion}
                                <button 
                                  onClick={() => handleAdminResponse(selectedComplaint.id, aiSuggestion)}
                                  className="mt-2 w-full py-1 bg-indigo-600 text-white rounded-lg font-bold hover:bg-indigo-700 transition-colors"
                                >
                                  이 답변으로 등록
                                </button>
                              </div>
                            )}

                            <textarea 
                              rows={4}
                              placeholder="답변 내용을 입력하세요..."
                              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                              defaultValue={selectedComplaint.admin_response || ''}
                              onBlur={(e) => {
                                if (e.target.value && e.target.value !== selectedComplaint.admin_response) {
                                  handleAdminResponse(selectedComplaint.id, e.target.value);
                                }
                              }}
                            />
                            <p className="mt-2 text-[10px] text-slate-400 text-center italic">입력 후 포커스를 해제하면 자동 저장됩니다.</p>
                          </div>
                        </div>
                      </motion.div>
                    ) : (
                      <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-12 text-center sticky top-24">
                        <MessageSquare size={48} className="mx-auto text-slate-200 mb-4" />
                        <p className="text-slate-400 font-medium">민원을 선택하여<br />상세 내용을 확인하세요.</p>
                      </div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="max-w-5xl mx-auto px-4 py-12 border-t border-slate-100 mt-12">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2 opacity-50">
            <Home size={18} />
            <span className="text-sm font-medium">아파트 민원 관리 시스템</span>
          </div>
          <p className="text-xs text-slate-400">© 2026 Apartment Management System. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
