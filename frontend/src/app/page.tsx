"use client";

import { FormEvent, useState, useEffect } from "react";
import { 
  Link as LinkIcon, BarChart3, Zap, Shield, Clock, QrCode as QrCodeIcon,
  Copy, Check, ExternalLink, Eye, EyeOff, Calendar, Tag, Trash2,
  Edit, Download, Upload, TrendingUp, Globe, Smartphone, Chrome
} from "lucide-react";
import QRCode from 'qrcode';
import { toast, Toaster } from 'react-hot-toast';
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';

// Auto-detect API base URL
// Priority: 1) Environment variable, 2) Same host as frontend, 3) Localhost
const API_BASE = process.env.NEXT_PUBLIC_API_BASE 
  || (typeof window !== 'undefined' && window.location.hostname !== 'localhost' 
      ? `${window.location.protocol}//${window.location.hostname}:18080`
      : "http://localhost:18080");

type URLRecord = {
  short_url: string;
  short_code: string;
  long_url: string;
  title?: string;
  tags?: string;
  created_at: string;
  expires_at?: string;
  is_active: number;
  click_count: number;
  password_protected?: boolean;
};

type AnalyticsData = {
  short_url: string;
  long_url: string;
  title?: string;
  click_count: number;
  device_stats: { device_type: string; count: number }[];
  browser_stats: { browser: string; count: number }[];
  daily_clicks: { date: string; count: number }[];
  access_history: {
    accessed_at: string;
    user_agent: string;
    referer: string;
    device_type: string;
    browser: string;
    country: string;
  }[];
};

const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981'];

export default function Home() {
  const [activeTab, setActiveTab] = useState<'shorten' | 'analytics' | 'bulk' | 'dashboard'>('shorten');
  const [darkMode, setDarkMode] = useState(false);
  
  // Shorten state
  const [longUrl, setLongUrl] = useState("");
  const [customCode, setCustomCode] = useState("");
  const [title, setTitle] = useState("");
  const [tags, setTags] = useState("");
  const [password, setPassword] = useState("");
  const [expiresInDays, setExpiresInDays] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [shortResult, setShortResult] = useState<any>(null);
  const [shortError, setShortError] = useState<string | null>(null);
  const [shortLoading, setShortLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [qrCode, setQrCode] = useState<string | null>(null);

  // Analytics state
  const [analyticsKey, setAnalyticsKey] = useState("");
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  // Bulk state
  const [bulkUrls, setBulkUrls] = useState("");
  const [bulkResults, setBulkResults] = useState<any[]>([]);
  const [bulkLoading, setBulkLoading] = useState(false);

  // Dashboard state
  const [urls, setUrls] = useState<URLRecord[]>([]);
  const [dashboardLoading, setDashboardLoading] = useState(false);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  async function handleShorten(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setShortError(null);
    setShortResult(null);
    setQrCode(null);

    if (!longUrl.trim()) {
      setShortError("Please enter a URL.");
      return;
    }

    setShortLoading(true);
    try {
      const payload: any = { long_url: longUrl.trim() };
      if (customCode) payload.custom_code = customCode;
      if (title) payload.title = title;
      if (tags) payload.tags = tags;
      if (password) payload.password = password;
      if (expiresInDays) payload.expires_in_days = parseInt(expiresInDays);

      const res = await fetch(`${API_BASE}/shorten`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to shorten URL");
      }
      
      const data = await res.json();
      setShortResult(data);
      
      // Generate QR code
      const qr = await QRCode.toDataURL(data.short_url);
      setQrCode(qr);
      
      toast.success("URL shortened successfully!", {
        icon: '🎉',
        style: {
          background: darkMode ? '#1f2937' : '#fff',
          color: darkMode ? '#f3f4f6' : '#111',
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to shorten URL";
      setShortError(msg);
      toast.error(msg);
    } finally {
      setShortLoading(false);
    }
  }

  async function handleAnalytics(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAnalyticsError(null);
    setAnalytics(null);

    if (!analyticsKey.trim()) {
      setAnalyticsError("Enter a short code.");
      return;
    }

    setAnalyticsLoading(true);
    try {
      const key = analyticsKey.trim().split('/').filter(Boolean).pop() || '';
      const res = await fetch(`${API_BASE}/analytics/${key}`);
      
      if (res.status === 404) {
        setAnalyticsError("No analytics found for this short URL.");
        return;
      }
      if (!res.ok) {
        throw new Error("Failed to fetch analytics");
      }
      
      const data = await res.json();
      setAnalytics(data);
      toast.success("Analytics loaded!");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to fetch analytics";
      setAnalyticsError(msg);
      toast.error(msg);
    } finally {
      setAnalyticsLoading(false);
    }
  }

  async function handleBulkShorten(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBulkResults([]);
    
    const urls = bulkUrls.split('\n').filter(u => u.trim());
    if (urls.length === 0) {
      toast.error("Enter at least one URL");
      return;
    }

    setBulkLoading(true);
    try {
      const res = await fetch(`${API_BASE}/bulk-shorten`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls }),
      });
      
      if (!res.ok) throw new Error("Bulk shortening failed");
      
      const data = await res.json();
      setBulkResults(data.results);
      toast.success(`${data.results.filter((r: any) => r.success).length} URLs shortened!`);
    } catch (err) {
      toast.error("Bulk shortening failed");
    } finally {
      setBulkLoading(false);
    }
  }

  async function loadDashboard() {
    setDashboardLoading(true);
    try {
      const res = await fetch(`${API_BASE}/dashboard`);
      if (!res.ok) throw new Error("Failed to load dashboard");
      const data = await res.json();
      setUrls(data.urls);
    } catch (err) {
      toast.error("Failed to load dashboard");
    } finally {
      setDashboardLoading(false);
    }
  }

  useEffect(() => {
    if (activeTab === 'dashboard') {
      loadDashboard();
    }
  }, [activeTab]);

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className={`min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 transition-all`}>
      <Toaster position="top-right" />
      
      {/* Header */}
      <header className="border-b border-gray-200 dark:border-gray-700 bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center shadow-lg">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  LinkSnap Pro
                </h1>
                <p className="text-xs text-gray-500 dark:text-gray-400">Advanced URL Shortener</p>
              </div>
            </div>
            
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              {darkMode ? '🌞' : '🌙'}
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div className="text-center mb-12 animate-fade-in">
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-4">
            Shorten, Track, and <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Optimize</span>
          </h2>
          <p className="text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Create custom short links with password protection, expiration dates, QR codes, and powerful analytics.
          </p>
          
          {/* Features */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8 max-w-4xl mx-auto">
            {[
              { icon: Shield, text: "Password Protected" },
              { icon: Clock, text: "Link Expiration" },
              { icon: QrCodeIcon, text: "QR Codes" },
              { icon: BarChart3, text: "Advanced Analytics" },
            ].map((feature, idx) => (
              <div key={idx} className="flex flex-col items-center p-4 bg-white dark:bg-gray-800 rounded-lg shadow-md hover:shadow-lg transition-shadow">
                <feature.icon className="w-8 h-8 text-blue-600 mb-2" />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{feature.text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex space-x-2 mb-6 overflow-x-auto pb-2">
          {[
            { id: 'shorten', label: 'Shorten URL', icon: LinkIcon },
            { id: 'analytics', label: 'Analytics', icon: BarChart3 },
            { id: 'bulk', label: 'Bulk Shorten', icon: Upload },
            { id: 'dashboard', label: 'Dashboard', icon: TrendingUp },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center space-x-2 px-6 py-3 rounded-lg font-medium transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-lg'
                  : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
            >
              <tab.icon className="w-5 h-5" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Shorten Tab */}
        {activeTab === 'shorten' && (
          <div className="grid md:grid-cols-2 gap-6 animate-slide-up">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 md:p-8">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Create Short Link</h3>
              
              <form onSubmit={handleShorten} className="space-y-4">
                <Input
                  type="url"
                  label="Long URL"
                  placeholder="https://example.com/very/long/url"
                  value={longUrl}
                  onChange={(e) => setLongUrl(e.target.value)}
                  icon={<LinkIcon className="w-5 h-5" />}
                  required
                />
                
                <Input
                  label="Custom Code (optional)"
                  placeholder="my-custom-link"
                  value={customCode}
                  onChange={(e) => setCustomCode(e.target.value)}
                  icon={<Edit className="w-5 h-5" />}
                />
                
                <Input
                  label="Title (optional)"
                  placeholder="My Awesome Link"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
                
                <Input
                  label="Tags (optional)"
                  placeholder="marketing, campaign"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  icon={<Tag className="w-5 h-5" />}
                />
                
                <div>
                  <Input
                    type={showPassword ? "text" : "password"}
                    label="Password (optional)"
                    placeholder="Protect with password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    icon={<Shield className="w-5 h-5" />}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-sm text-blue-600 mt-1"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4 inline" /> : <Eye className="w-4 h-4 inline" />}
                    {showPassword ? ' Hide' : ' Show'}
                  </button>
                </div>
                
                <Input
                  type="number"
                  label="Expires in (days, optional)"
                  placeholder="7"
                  value={expiresInDays}
                  onChange={(e) => setExpiresInDays(e.target.value)}
                  icon={<Clock className="w-5 h-5" />}
                  min="1"
                />
                
                <Button type="submit" loading={shortLoading} className="w-full" size="lg">
                  <Zap className="w-5 h-5" />
                  Create Short Link
                </Button>
              </form>
              
              {shortError && (
                <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg">
                  {shortError}
                </div>
              )}
            </div>
            
            {/* Result Card */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 md:p-8">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Result</h3>
              
              {shortResult ? (
                <div className="space-y-4 animate-bounce-in">
                  <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border-2 border-green-200 dark:border-green-800">
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Your short link:</p>
                    <div className="flex items-center space-x-2">
                      <a
                        href={shortResult.short_url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 text-blue-600 dark:text-blue-400 font-mono text-lg hover:underline"
                      >
                        {shortResult.short_url}
                      </a>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyToClipboard(shortResult.short_url)}
                      >
                        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      </Button>
                    </div>
                  </div>
                  
                  {shortResult.password_protected && (
                    <div className="flex items-center space-x-2 text-amber-600 dark:text-amber-400">
                      <Shield className="w-5 h-5" />
                      <span>Password protected</span>
                    </div>
                  )}
                  
                  {shortResult.expires_at && (
                    <div className="flex items-center space-x-2 text-gray-600 dark:text-gray-400">
                      <Calendar className="w-5 h-5" />
                      <span>Expires: {new Date(shortResult.expires_at).toLocaleDateString()}</span>
                    </div>
                  )}
                  
                  {qrCode && (
                    <div className="flex flex-col items-center space-y-2 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">QR Code</p>
                      <img src={qrCode} alt="QR Code" className="w-48 h-48" />
                      <a
                        href={qrCode}
                        download="qrcode.png"
                        className="text-sm text-blue-600 hover:underline flex items-center space-x-1"
                      >
                        <Download className="w-4 h-4" />
                        <span>Download</span>
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-gray-400 dark:text-gray-500">
                  <QrCodeIcon className="w-20 h-20 mb-4" />
                  <p>Your shortened link will appear here</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Analytics Tab */}
        {activeTab === 'analytics' && (
          <div className="space-y-6 animate-slide-up">
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 md:p-8">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">View Analytics</h3>
              
              <form onSubmit={handleAnalytics} className="flex space-x-2">
                <Input
                  placeholder="Enter short code or full URL"
                  value={analyticsKey}
                  onChange={(e) => setAnalyticsKey(e.target.value)}
                  className="flex-1"
                  icon={<BarChart3 className="w-5 h-5" />}
                  required
                />
                <Button type="submit" loading={analyticsLoading}>
                  Analyze
                </Button>
              </form>
              
              {analyticsError && (
                <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg">
                  {analyticsError}
                </div>
              )}
            </div>
            
            {analytics && (
              <div className="grid md:grid-cols-2 gap-6 animate-bounce-in">
                {/* Overview */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6">
                  <h4 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Overview</h4>
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Long URL</p>
                      <a href={analytics.long_url} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline flex items-center space-x-1">
                        <span className="truncate">{analytics.long_url}</span>
                        <ExternalLink className="w-4 h-4 flex-shrink-0" />
                      </a>
                    </div>
                    {analytics.title && (
                      <div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">Title</p>
                        <p className="font-medium text-gray-900 dark:text-white">{analytics.title}</p>
                      </div>
                    )}
                    <div>
                      <p className="text-sm text-gray-600 dark:text-gray-400">Total Clicks</p>
                      <p className="text-3xl font-bold text-blue-600">{analytics.click_count}</p>
                    </div>
                  </div>
                </div>
                
                {/* Device Stats */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6">
                  <h4 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center space-x-2">
                    <Smartphone className="w-5 h-5" />
                    <span>Devices</span>
                  </h4>
                  {analytics.device_stats.length > 0 ? (
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie
                          data={analytics.device_stats}
                          dataKey="count"
                          nameKey="device_type"
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          label
                        >
                          {analytics.device_stats.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-gray-500">No data yet</p>
                  )}
                </div>
                
                {/* Browser Stats */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6">
                  <h4 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center space-x-2">
                    <Chrome className="w-5 h-5" />
                    <span>Browsers</span>
                  </h4>
                  {analytics.browser_stats.length > 0 ? (
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={analytics.browser_stats}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="browser" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="count" fill="#3b82f6" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-gray-500">No data yet</p>
                  )}
                </div>
                
                {/* Daily Clicks */}
                <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6">
                  <h4 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Click Trend</h4>
                  {analytics.daily_clicks.length > 0 ? (
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={analytics.daily_clicks.reverse()}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="count" fill="#8b5cf6" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-gray-500">No data yet</p>
                  )}
                </div>
                
                {/* Recent Clicks */}
                <div className="md:col-span-2 bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6">
                  <h4 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Recent Clicks</h4>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b dark:border-gray-700">
                          <th className="text-left p-2">Time</th>
                          <th className="text-left p-2">Device</th>
                          <th className="text-left p-2">Browser</th>
                          <th className="text-left p-2">Location</th>
                        </tr>
                      </thead>
                      <tbody>
                        {analytics.access_history.slice(0, 10).map((entry, idx) => (
                          <tr key={idx} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700">
                            <td className="p-2">{new Date(entry.accessed_at).toLocaleString()}</td>
                            <td className="p-2">{entry.device_type || 'Unknown'}</td>
                            <td className="p-2">{entry.browser || 'Unknown'}</td>
                            <td className="p-2">{entry.country || 'Unknown'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Bulk Tab */}
        {activeTab === 'bulk' && (
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 md:p-8 animate-slide-up">
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Bulk URL Shortener</h3>
            
            <form onSubmit={handleBulkShorten} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Enter URLs (one per line, max 100)
                </label>
                <textarea
                  value={bulkUrls}
                  onChange={(e) => setBulkUrls(e.target.value)}
                  rows={10}
                  placeholder="https://example.com/page1&#10;https://example.com/page2&#10;https://example.com/page3"
                  className="w-full px-4 py-3 rounded-lg border-2 border-gray-300 focus:border-blue-500 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  required
                />
              </div>
              
              <Button type="submit" loading={bulkLoading} size="lg">
                <Upload className="w-5 h-5" />
                Shorten All
              </Button>
            </form>
            
            {bulkResults.length > 0 && (
              <div className="mt-6">
                <h4 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                  Results ({bulkResults.filter(r => r.success).length}/{bulkResults.length} successful)
                </h4>
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {bulkResults.map((result, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded-lg ${
                        result.success
                          ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800'
                          : 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm truncate flex-1">{result.long_url}</span>
                        {result.success ? (
                          <div className="flex items-center space-x-2">
                            <a
                              href={result.short_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-blue-600 hover:underline text-sm"
                            >
                              {result.short_code}
                            </a>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => copyToClipboard(result.short_url)}
                            >
                              <Copy className="w-4 h-4" />
                            </Button>
                          </div>
                        ) : (
                          <span className="text-red-600 text-sm">Failed</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-6 md:p-8 animate-slide-up">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white">URL Dashboard</h3>
              <Button onClick={loadDashboard} loading={dashboardLoading}>
                Refresh
              </Button>
            </div>
            
            {urls.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b-2 dark:border-gray-700">
                      <th className="text-left p-3">Short Code</th>
                      <th className="text-left p-3">Long URL</th>
                      <th className="text-left p-3">Clicks</th>
                      <th className="text-left p-3">Created</th>
                      <th className="text-left p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {urls.map((url, idx) => (
                      <tr key={idx} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="p-3">
                          <a
                            href={url.short_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-blue-600 hover:underline font-mono"
                          >
                            {url.short_code}
                          </a>
                        </td>
                        <td className="p-3 max-w-xs truncate">{url.long_url}</td>
                        <td className="p-3 font-semibold">{url.click_count}</td>
                        <td className="p-3 text-gray-600 dark:text-gray-400">
                          {new Date(url.created_at).toLocaleDateString()}
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-1 rounded-full text-xs ${
                              url.is_active
                                ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                                : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-400'
                            }`}
                          >
                            {url.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : dashboardLoading ? (
              <div className="text-center py-12 text-gray-500">Loading...</div>
            ) : (
              <div className="text-center py-12 text-gray-500">No URLs yet. Create your first link!</div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="border-t border-gray-200 dark:border-gray-700 bg-white/80 dark:bg-gray-800/80 backdrop-blur-lg mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="text-center text-gray-600 dark:text-gray-400 text-sm">
            <p>Built with ❤️ using C++17 + Crow + SQLite + Next.js + React</p>
            <p className="mt-1">Advanced features: Custom URLs • QR Codes • Analytics • Password Protection • Expiration • Bulk Operations</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
