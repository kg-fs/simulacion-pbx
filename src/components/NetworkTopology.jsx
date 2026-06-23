import React from 'react';

const NODES = {
  EXT_101: { x: 100, y: 90, label: 'Ext 101 (Admin)', sub: 'Tel. Analógico', type: 'physical' },
  EXT_102: { x: 100, y: 230, label: 'Ext 102 (Recep)', sub: 'Tel. Analógico', type: 'physical' },
  PBX_PHYSICAL: { x: 280, y: 160, label: 'PBX Física Local', sub: 'Conmutador Físico', type: 'physical' },
  VOIP_GATEWAY: { x: 450, y: 160, label: 'VoIP Gateway', sub: 'Puente SIP-Analógico', type: 'gateway' },
  PBX_VIRTUAL: { x: 620, y: 160, label: 'PBX Virtual Cloud', sub: 'Asterisk / Cloud', type: 'virtual' },
  EXT_501: { x: 800, y: 90, label: 'Ext 501 (Soporte)', sub: 'Laptop Softphone', type: 'virtual' },
  EXT_502: { x: 800, y: 230, label: 'Ext 502 (Gerencia)', sub: 'Teléfono IP', type: 'virtual' },
  SIP_TRUNK: { x: 620, y: 320, label: 'SIP Trunk', sub: 'Proveedor VoIP', type: 'virtual' },
  PSTN: { x: 450, y: 320, label: 'PSTN / Celular', sub: 'Red Pública Externa', type: 'external' }
};

const LINKS = [
  { from: 'EXT_101', to: 'PBX_PHYSICAL', label: 'Línea de Cobre' },
  { from: 'EXT_102', to: 'PBX_PHYSICAL', label: 'Línea de Cobre' },
  { from: 'PBX_PHYSICAL', to: 'VOIP_GATEWAY', label: 'Líneas Analógicas' },
  { from: 'VOIP_GATEWAY', to: 'PBX_VIRTUAL', label: 'Red SIP (IP)' },
  { from: 'PBX_VIRTUAL', to: 'EXT_501', label: 'WiFi/LAN (IP)' },
  { from: 'PBX_VIRTUAL', to: 'EXT_502', label: 'Cable LAN (IP)' },
  { from: 'PBX_VIRTUAL', to: 'SIP_TRUNK', label: 'Internet (SIP)' },
  { from: 'SIP_TRUNK', to: 'PSTN', label: 'Fibra / Cloud' },
  { from: 'PBX_PHYSICAL', to: 'PSTN', label: 'Troncales analógicas (FXO/E1)' }
];

export default function NetworkTopology({ routingPath, callState }) {
  const isLinkActive = (fromId, toId) => {
    if (!routingPath || routingPath.length < 2) return false;
    for (let i = 0; i < routingPath.length - 1; i++) {
      const current = routingPath[i];
      const next = routingPath[i + 1];
      if (
        (current === fromId && next === toId) ||
        (current === toId && next === fromId)
      ) {
        return true;
      }
    }
    return false;
  };

  const isNodeActive = (nodeId) => {
    return routingPath && routingPath.includes(nodeId);
  };

  const getColor = (type) => {
    if (type === 'physical') return 'var(--color-physical)';
    if (type === 'virtual') return 'var(--color-virtual)';
    if (type === 'gateway') return '#a855f7';
    return 'var(--text-secondary)';
  };

  return (
    <div className="panel" style={{ flex: 1 }}>
      <h2 className="panel-title virtual">
        Topología Híbrida e Enrutamiento
      </h2>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
        <span>Esquema interactivo de conexión empresarial</span>
        <span style={{ color: 'var(--color-active)', fontWeight: '500' }}>
          {callState === 'CONNECTED' ? '● Audio en tránsito (RTP)' : ''}
          {callState === 'DIALING' || callState === 'RINGING' ? '● Señalización en curso (SIP)' : ''}
        </span>
      </div>

      <div className="topology-container">
        <svg
          viewBox="0 0 900 400"
          width="100%"
          height="100%"
          style={{ background: '#070b13' }}
        >
          <defs>
            <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
              <path d="M 30 0 L 0 0 0 30" fill="none" stroke="rgba(255, 255, 255, 0.02)" strokeWidth="1" />
            </pattern>
            <filter id="glow-virtual" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
            <filter id="glow-physical" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="6" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
            <filter id="glow-active" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="8" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />

          <rect x="5" y="5" width="395" height="390" rx="10" fill="rgba(245, 158, 11, 0.015)" stroke="rgba(245, 158, 11, 0.05)" strokeWidth="1" />
          <rect x="500" y="5" width="395" height="390" rx="10" fill="rgba(56, 189, 248, 0.015)" stroke="rgba(56, 189, 248, 0.05)" strokeWidth="1" />
          
          <text x="200" y="30" textAnchor="middle" fill="var(--color-physical)" fontSize="11" fontWeight="bold" opacity="0.6" letterSpacing="1">INFRAESTRUCTURA FÍSICA</text>
          <text x="700" y="30" textAnchor="middle" fill="var(--color-virtual)" fontSize="11" fontWeight="bold" opacity="0.6" letterSpacing="1">INFRAESTRUCTURA VIRTUAL (IP)</text>

          {LINKS.map((link, idx) => {
            const fromNode = NODES[link.from];
            const toNode = NODES[link.to];
            const active = isLinkActive(link.from, link.to);
            const isCallConnected = callState === 'CONNECTED';
            
            let lineClass = 'link-line inactive';
            if (active) {
              if (isCallConnected) {
                lineClass = 'link-line active-call';
              } else {
                lineClass = fromNode.type === 'physical' && toNode.type === 'physical' 
                  ? 'link-line active-physical' 
                  : 'link-line active-virtual';
              }
            }

            return (
              <g key={idx}>
                {active && (
                  <line
                    x1={fromNode.x}
                    y1={fromNode.y}
                    x2={toNode.x}
                    y2={toNode.y}
                    stroke={isCallConnected ? 'var(--color-active)' : getColor(fromNode.type)}
                    strokeWidth={isCallConnected ? 8 : 5}
                    opacity="0.25"
                    filter="url(#glow-active)"
                  />
                )}
                <line
                  x1={fromNode.x}
                  y1={fromNode.y}
                  x2={toNode.x}
                  y2={toNode.y}
                  className={lineClass}
                />
              </g>
            );
          })}

          {Object.entries(NODES).map(([id, node]) => {
            const active = isNodeActive(id);
            const isCallConnected = callState === 'CONNECTED';
            
            let strokeColor = 'rgba(255, 255, 255, 0.15)';
            let fillNode = '#111827';
            let glow = 'none';

            if (active) {
              if (isCallConnected) {
                strokeColor = 'var(--color-active)';
                glow = 'url(#glow-active)';
              } else {
                strokeColor = getColor(node.type);
                glow = node.type === 'physical' ? 'url(#glow-physical)' : 'url(#glow-virtual)';
              }
              fillNode = '#1f2937';
            }

            return (
              <g key={id} className="node" transform={`translate(${node.x}, ${node.y})`}>
                {active && (
                  <circle
                    r="24"
                    fill="none"
                    stroke={isCallConnected ? 'var(--color-active)' : strokeColor}
                    strokeWidth="1.5"
                    opacity="0.6"
                    className="glow-ring"
                    style={{ transformOrigin: '0px 0px' }}
                  />
                )}
                
                <circle
                  r="18"
                  fill={fillNode}
                  stroke={strokeColor}
                  strokeWidth="2.5"
                  filter={glow}
                />

                {id.startsWith('EXT_10') && (
                  <path d="M-6 -4 h12 v2 h-12 z M-4 -2 h8 v6 h-8 z M-2 4 h4 v1 h-4 z" fill={active ? 'var(--color-physical)' : 'var(--text-secondary)'} />
                )}
                {id.startsWith('EXT_50') && (
                  <path d="M-5 -8 h10 v16 h-10 z M-3 -6 h6 v10 h-6 z M-1 6 h2 v1 h-2 z" fill={active ? 'var(--color-virtual)' : 'var(--text-secondary)'} />
                )}
                {id === 'PBX_PHYSICAL' && (
                  <path d="M-8 -6 h16 v12 h-16 z M-4 -2 h2 v2 h-2 z M2 -2 h2 v2 h-2 z M-4 2 h2 v2 h-2 z M2 2 h2 v2 h-2 z" fill={active ? 'var(--color-physical)' : 'var(--text-secondary)'} />
                )}
                {id === 'PBX_VIRTUAL' && (
                  <g fill={active ? 'var(--color-virtual)' : 'var(--text-secondary)'}>
                    <path d="M0 -10 A 8 8 0 0 1 8 -3 A 6 6 0 0 1 4 8 A 7 7 0 0 1 -7 5 A 8 8 0 0 1 0 -10 Z" opacity="0.8" />
                  </g>
                )}
                {id === 'VOIP_GATEWAY' && (
                  <g fill={active ? '#c084fc' : 'var(--text-secondary)'}>
                    <rect x="-8" y="-6" width="16" height="12" rx="1" />
                    <circle cx="-3" cy="0" r="1.5" fill="#111827" />
                    <circle cx="3" cy="0" r="1.5" fill="#111827" />
                    <line x1="-3" y1="-2" x2="3" y2="2" stroke="#111827" strokeWidth="1" />
                  </g>
                )}
                {id === 'SIP_TRUNK' && (
                  <path d="M-8 -3 L0 -8 L8 -3 L8 7 L-8 7 Z M-3 1 h6 v2 h-6 z" fill={active ? 'var(--color-virtual)' : 'var(--text-secondary)'} />
                )}
                {id === 'PSTN' && (
                  <path d="M0 -8 A 8 8 0 1 0 0 8 A 8 8 0 1 0 0 -8 M-8 0 h16 M-5 -5 Q0 -2 5 -5 M-5 5 Q0 2 5 5" fill="none" stroke={active ? 'var(--text-main)' : 'var(--text-secondary)'} strokeWidth="1.5" />
                )}

                <text y="32" className="node-label">
                  {node.label}
                </text>
                <text y="43" className="node-desc">
                  {node.sub}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div style={legendStyle}>
        <div style={legendItemStyle}>
          <span style={colorBoxStyle('var(--color-physical)')} />
          <span>Físico / Analógico (Cable de cobre)</span>
        </div>
        <div style={legendItemStyle}>
          <span style={colorBoxStyle('#a855f7')} />
          <span>Conversión Gateway</span>
        </div>
        <div style={legendItemStyle}>
          <span style={colorBoxStyle('var(--color-virtual)')} />
          <span>VoIP / Virtual (Internet / Protocolo IP)</span>
        </div>
      </div>
    </div>
  );
}

const legendStyle = {
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'center',
  gap: '1.5rem',
  marginTop: '1rem',
  fontSize: '0.8rem',
  color: 'var(--text-secondary)'
};

const legendItemStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '0.4rem'
};

const colorBoxStyle = (color) => ({
  width: '12px',
  height: '12px',
  borderRadius: '3px',
  backgroundColor: color
});
