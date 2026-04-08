import React, { useState, useMemo } from 'react';
import { 
  ChevronUp, ChevronDown, Search, ArrowLeft, ArrowRight, 
  ListFilter, SortAsc, SortDesc, Filter, Download, Table as TableIcon
} from 'lucide-react';

const TableRenderer = ({ data }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  if (!data || !Array.isArray(data) || data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-20 bg-black/20 rounded-3xl border border-dashed border-white/10 animate-premium-slide">
        <div className="p-4 rounded-full bg-slate-900/50 mb-4">
           <TableIcon size={32} className="text-slate-700" />
        </div>
        <p className="text-slate-500 font-medium tracking-tight">Technical details will appear in table format here.</p>
      </div>
    );
  }

  const headers = Object.keys(data[0]);

  // Handle Sort
  const requestSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  // Filter and Sort Logic
  const processedData = useMemo(() => {
    let filtered = data.filter(item => 
      Object.values(item).some(val => 
        String(val).toLowerCase().includes(searchTerm.toLowerCase())
      )
    );

    if (sortConfig.key) {
      filtered.sort((a, b) => {
        const aVal = a[sortConfig.key] ?? '';
        const bVal = b[sortConfig.key] ?? '';
        
        if (aVal < bVal) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aVal > bVal) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }

    return filtered;
  }, [data, searchTerm, sortConfig]);

  // Pagination Logic
  const totalPages = Math.ceil(processedData.length / itemsPerPage);
  const paginatedData = processedData.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const downloadCSV = () => {
    if (processedData.length === 0) return;
    const csvContent = [
      headers.join(','),
      ...processedData.map(row => headers.map(h => `"${String(row[h]).replace(/"/g, '""')}"`).join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'voxnote_data_analysis.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="table-viz-container animate-premium-slide" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{ background: 'var(--accent-gradient)', padding: '8px', borderRadius: '10px', display: 'flex' }}>
          <TableIcon size={18} color="white" />
        </div>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>Data Analysis Table</h3>
      </div>

      {/* Table Controls */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '250px' }}>
          <Search size={18} style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)', opacity: 0.6 }} />
          <input 
            type="text" 
            placeholder="Search within table..." 
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            style={{ 
              width: '100%', padding: '14px 16px 14px 48px', background: 'rgba(255,255,255,0.03)', 
              border: '1px solid var(--surface-border)', borderRadius: '18px', color: 'white', 
              fontSize: '0.95rem', outline: 'none', transition: 'all 0.3s' 
            }}
            onFocus={(e) => e.target.style.borderColor = 'var(--accent-secondary)'}
            onBlur={(e) => e.target.style.borderColor = 'var(--surface-border)'}
          />
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button 
            onClick={downloadCSV}
            className="hover-lift"
            style={{ 
              display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 20px', 
              background: 'rgba(255,255,255,0.04)', border: '1px solid var(--surface-border)', 
              borderRadius: '16px', color: 'var(--text-secondary)', fontWeight: 600, fontSize: '0.85rem',
              transition: 'all 0.2s', cursor: 'pointer'
            }}
            onMouseOver={(e) => { e.currentTarget.style.color = 'white'; e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; }}
            onMouseOut={(e) => { e.currentTarget.style.color = 'var(--text-secondary)'; e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; }}
          >
            <Download size={14} /> Export CSV
          </button>
          <div className="info-badge" style={{ padding: '12px 20px', borderRadius: '16px', background: 'rgba(139, 92, 246, 0.1)', color: 'var(--accent-secondary)', fontWeight: 700, border: '1px solid rgba(139, 92, 246, 0.2)' }}>
            <ListFilter size={14} style={{ marginRight: '8px' }} /> {processedData.length} ROWS
          </div>
        </div>
      </div>

      {/* Table Body with Sticky Header */}
      <div className="glass-panel" style={{ 
        maxHeight: '600px', overflowY: 'auto', background: 'rgba(0,0,0,0.25)', 
        border: '1px solid var(--surface-border)', borderRadius: '28px',
        boxShadow: '0 20px 50px rgba(0,0,0,0.3), inset 0 0 20px rgba(255,255,255,0.02)'
      }}>
        <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, textAlign: 'left', fontSize: '0.95rem' }}>
          <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
            <tr style={{ background: 'rgba(15, 20, 28, 0.95)', backdropFilter: 'blur(10px)' }}>
              {headers.map((header, i) => (
                <th 
                  key={header} 
                  onClick={() => requestSort(header)} 
                  style={{ 
                    padding: '24px 20px', color: 'var(--accent-secondary)', fontWeight: 800, 
                    textTransform: 'uppercase', letterSpacing: '0.08em', cursor: 'pointer',
                    borderBottom: '2px solid var(--surface-border)', whiteSpace: 'nowrap',
                    transition: 'all 0.2s',
                    fontSize: '0.75rem',
                    borderRadius: i === 0 ? '28px 0 0 0' : i === headers.length - 1 ? '0 28px 0 0' : '0'
                  }}
                  className="hover:bg-white/5"
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {header.replace(/_/g, ' ').replace(/Column\d+/, header)}
                    <div style={{ display: 'flex', flexDirection: 'column', opacity: sortConfig.key === header ? 1 : 0.2 }}>
                      <ChevronUp size={12} style={{ marginBottom: '-6px', color: sortConfig.key === header && sortConfig.direction === 'asc' ? 'white' : 'inherit' }} />
                      <ChevronDown size={12} style={{ color: sortConfig.key === header && sortConfig.direction === 'desc' ? 'white' : 'inherit' }} />
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody style={{ background: 'transparent' }}>
            {paginatedData.length > 0 ? (
              paginatedData.map((row, rowIndex) => (
                <tr key={rowIndex} className="hover:bg-white/[0.04]" style={{ borderBottom: '1px solid rgba(255,255,255,0.03)', transition: 'background 0.3s ease' }}>
                  {headers.map(header => (
                    <td key={header} style={{ padding: '20px', color: 'var(--text-secondary)', lineHeight: 1.7, borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                      {typeof row[header] === 'object' ? JSON.stringify(row[header]) : String(row[header] || '—').replace(/\*\*(.*?)\*\*/g, '$1')}
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={headers.length} style={{ padding: '80px 40px', textAlign: 'center', color: 'var(--text-secondary)', fontStyle: 'italic', opacity: 0.5 }}>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
                    <Search size={32} />
                    <span>No matching details found in this analysis.</span>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Container */}
      {totalPages > 1 && (
        <div style={{ 
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', 
          background: 'rgba(255,255,255,0.02)', padding: '16px 24px', borderRadius: '20px',
          border: '1px solid var(--surface-border)'
        }}>
          <button 
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(prev => prev - 1)}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 18px', 
              background: 'rgba(255,255,255,0.05)', border: '1px solid var(--surface-border)', 
              borderRadius: '14px', color: 'white', fontWeight: 700, fontSize: '0.8rem',
              opacity: currentPage === 1 ? 0.3 : 1, transition: 'all 0.2s', cursor: 'pointer'
            }}
            className="hover:bg-white/10 hover-lift"
          >
            <ArrowLeft size={16} /> Previous
          </button>
          
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 800, letterSpacing: '0.1em' }}>
            PAGE <span style={{ color: 'var(--accent-secondary)' }}>{currentPage}</span> / {totalPages}
          </div>
          
          <button 
            disabled={currentPage === totalPages}
            onClick={() => setCurrentPage(prev => prev + 1)}
            style={{ 
              display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 18px', 
              background: 'rgba(255,255,255,0.05)', border: '1px solid var(--surface-border)', 
              borderRadius: '14px', color: 'white', fontWeight: 700, fontSize: '0.8rem',
              opacity: currentPage === totalPages ? 0.3 : 1, transition: 'all 0.2s', cursor: 'pointer'
            }}
            className="hover:bg-white/10 hover-lift"
          >
            Next <ArrowRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
};

export default TableRenderer;
