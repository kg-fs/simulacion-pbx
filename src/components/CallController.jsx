import React, { useState, useEffect } from 'react';
import { Phone, PhoneOff, Smartphone, MonitorPlay, User, Keyboard } from 'lucide-react';

const EXTENSIONS = [
  { id: '101', name: 'Ext 101 - Admin (Física)', type: 'physical' },
  { id: '102', name: 'Ext 102 - Recepción (Física)', type: 'physical' },
  { id: '501', name: 'Ext 501 - Soporte (Virtual)', type: 'virtual' },
  { id: '502', name: 'Ext 502 - Gerencia (Virtual)', type: 'virtual' },
  { id: 'PSTN_EXT', name: 'Línea Externa (Celular/PSTN)', type: 'external' }
];

export default function CallController({
  callState,
  caller,
  setCaller,
  callee,
  setCallee,
  onInitiateCall,
  onHangupCall,
  playDtmf,
  dialedDigits,
  setDialedDigits
}) {
  const [activeTab, setActiveTab] = useState('keypad');

  useEffect(() => {
    setDialedDigits('');
    if (callState === 'IDLE') {
      setCallee('');
    }
  }, [caller, callState, setDialedDigits, setCallee]);

  const handleKeypadClick = (digit) => {
    if (callState !== 'IDLE' && callState !== 'DIALING') return;
    playDtmf(digit);
    const newDigits = dialedDigits + digit;
    setDialedDigits(newDigits);
    setCallee(newDigits);
  };

  const handleBackspace = () => {
    const newDigits = dialedDigits.slice(0, -1);
    setDialedDigits(newDigits);
    setCallee(newDigits);
  };

  const selectPreset = (extId) => {
    if (callState !== 'IDLE') return;
    if (extId === caller) return;
    setDialedDigits(extId);
    setCallee(extId);
  };

  const getExtBadgeIcon = (type) => {
    switch (type) {
      case 'physical': return <User size={12} className="text-amber-500" />;
      case 'virtual': return <Smartphone size={12} className="text-sky-500" />;
      default: return <MonitorPlay size={12} className="text-slate-400" />;
    }
  };

  return (
    <div className="panel">
      <h2 className="panel-title active">
        <Phone size={20} /> Control de Llamadas
      </h2>

      <div className="input-group">
        <label className="input-label">Dispositivo de Origen (Quien Llama):</label>
        <select
          className="select-custom"
          value={caller}
          onChange={(e) => setCaller(e.target.value)}
          disabled={callState !== 'IDLE'}
        >
          {EXTENSIONS.map((ext) => (
            <option key={ext.id} value={ext.id}>
              {ext.name}
            </option>
          ))}
        </select>
      </div>

      <div className="phone-screen" style={screenStyle}>
        <div style={screenHeaderStyle}>
          <span style={screenStatusStyle(callState)}>
            {callState === 'IDLE' && 'LISTO'}
            {callState === 'DIALING' && 'MARCANDO...'}
            {callState === 'RINGING' && 'TIMBRANDO...'}
            {callState === 'CONNECTED' && 'CONECTADO'}
            {callState === 'DISCONNECTED' && 'COLGANDO...'}
            {callState === 'BUSY' && 'OCUPADO'}
          </span>
          <span style={screenSrcStyle}>Desde: Ext {caller === 'PSTN_EXT' ? 'Ext.' : caller}</span>
        </div>
        <div style={screenNumberStyle}>
          {dialedDigits || <span style={{ color: 'var(--text-muted)' }}>Marque Número...</span>}
        </div>
        {callState === 'CONNECTED' && (
          <div style={screenVoiceStyle}>
            <div className="glow-ring" style={voiceIndicatorStyle} />
            <span style={{ fontSize: '0.8rem', color: 'var(--color-active)' }}>Canal de voz activo (RTP)</span>
          </div>
        )}
      </div>

      <div style={tabContainerStyle}>
        <button
          onClick={() => setActiveTab('keypad')}
          style={activeTab === 'keypad' ? activeTabStyle : tabStyle}
          disabled={callState !== 'IDLE'}
        >
          <Keyboard size={16} /> Teclado
        </button>
        <button
          onClick={() => setActiveTab('presets')}
          style={activeTab === 'presets' ? activeTabStyle : tabStyle}
          disabled={callState !== 'IDLE'}
        >
          <User size={16} /> Directorio Interno
        </button>
      </div>

      {activeTab === 'keypad' ? (
        <div style={keypadGridStyle}>
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((digit) => (
            <button
              key={digit}
              onClick={() => handleKeypadClick(digit)}
              disabled={callState !== 'IDLE' && callState !== 'DIALING'}
              style={keypadButtonStyle}
              className="keypad-btn"
            >
              {digit}
            </button>
          ))}
          <button
            onClick={handleBackspace}
            disabled={(callState !== 'IDLE' && callState !== 'DIALING') || !dialedDigits}
            style={keypadActionButtonStyle}
          >
            ←
          </button>
          <button
            onClick={() => {
              setDialedDigits('');
              setCallee('');
            }}
            disabled={(callState !== 'IDLE' && callState !== 'DIALING') || !dialedDigits}
            style={keypadActionButtonStyle}
          >
            C
          </button>
        </div>
      ) : (
        <div style={presetsListStyle}>
          <label className="input-label" style={{ marginBottom: '0.25rem' }}>Seleccione una extensión de destino:</label>
          {EXTENSIONS.filter(ext => ext.id !== caller).map((ext) => (
            <button
              key={ext.id}
              onClick={() => selectPreset(ext.id)}
              disabled={callState !== 'IDLE'}
              style={presetButtonStyle(callee === ext.id)}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {getExtBadgeIcon(ext.type)}
                <span>{ext.name}</span>
              </div>
              <span style={{ fontSize: '0.8rem', opacity: 0.6 }}>{ext.id === 'PSTN_EXT' ? 'Externa' : `Ext. ${ext.id}`}</span>
            </button>
          ))}
        </div>
      )}

      <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem' }}>
        {callState === 'IDLE' ? (
          <button
            className="btn btn-primary"
            onClick={onInitiateCall}
            disabled={!callee}
            style={{ flex: 1 }}
          >
            <Phone size={18} /> Iniciar Llamada
          </button>
        ) : (
          <button
            className="btn btn-danger"
            onClick={onHangupCall}
            style={{ flex: 1 }}
          >
            <PhoneOff size={18} /> Colgar Llamada
          </button>
        )}
      </div>
    </div>
  );
}

const screenStyle = {
  background: 'linear-gradient(180deg, #090e18 0%, #030509 100%)',
  border: '1px solid rgba(255, 255, 255, 0.08)',
  borderRadius: '0.75rem',
  padding: '1.25rem',
  marginBottom: '1.25rem',
  boxShadow: 'inset 0 2px 10px rgba(0, 0, 0, 0.8)',
  minHeight: '110px',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'space-between'
};

const screenHeaderStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  fontSize: '0.75rem',
  color: 'var(--text-secondary)'
};

const screenStatusStyle = (state) => {
  let color = 'var(--text-muted)';
  if (state === 'CONNECTED') color = 'var(--color-active)';
  if (state === 'DIALING' || state === 'RINGING') color = 'var(--color-physical)';
  if (state === 'BUSY' || state === 'DISCONNECTED') color = 'var(--color-danger)';
  return {
    color,
    fontWeight: 'bold',
    letterSpacing: '0.5px'
  };
};

const screenSrcStyle = {
  fontSize: '0.75rem',
  opacity: 0.8
};

const screenNumberStyle = {
  fontSize: '1.6rem',
  fontFamily: 'var(--font-mono)',
  fontWeight: '600',
  marginTop: '0.5rem',
  marginBottom: '0.5rem',
  textAlign: 'center',
  letterSpacing: '1px',
  textShadow: '0 0 10px rgba(255, 255, 255, 0.05)'
};

const screenVoiceStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '0.5rem',
  justifyContent: 'center',
  marginTop: '0.25rem'
};

const voiceIndicatorStyle = {
  width: '8px',
  height: '8px',
  borderRadius: '50%',
  backgroundColor: 'var(--color-active)'
};

const tabContainerStyle = {
  display: 'flex',
  gap: '0.5rem',
  marginBottom: '1rem',
  borderBottom: '1px solid var(--border-color)',
  paddingBottom: '0.5rem'
};

const tabStyle = {
  background: 'transparent',
  border: 'none',
  color: 'var(--text-secondary)',
  padding: '0.4rem 0.8rem',
  fontSize: '0.85rem',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: '0.35rem',
  borderRadius: '0.35rem',
  transition: 'var(--transition-smooth)'
};

const activeTabStyle = {
  ...tabStyle,
  background: 'rgba(255, 255, 255, 0.06)',
  color: 'var(--text-main)',
  fontWeight: '500'
};

const keypadGridStyle = {
  display: 'grid',
  gridTemplateColumns: 'repeat(3, 1fr)',
  gap: '0.6rem',
  justifyItems: 'center'
};

const keypadButtonStyle = {
  width: '100%',
  aspectRatio: '1.8',
  background: 'rgba(255, 255, 255, 0.02)',
  border: '1px solid var(--border-color)',
  color: 'var(--text-main)',
  borderRadius: '0.5rem',
  fontSize: '1.2rem',
  fontFamily: 'var(--font-sans)',
  fontWeight: '500',
  cursor: 'pointer',
  transition: 'var(--transition-smooth)',
  outline: 'none'
};

const keypadActionButtonStyle = {
  ...keypadButtonStyle,
  fontSize: '1rem',
  background: 'rgba(255, 255, 255, 0.05)',
  color: 'var(--text-secondary)'
};

const presetsListStyle = {
  display: 'flex',
  flexDirection: 'column',
  gap: '0.5rem'
};

const presetButtonStyle = (isActive) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '0.75rem 1rem',
  background: isActive ? 'rgba(56, 189, 248, 0.1)' : 'rgba(255, 255, 255, 0.02)',
  border: `1px solid ${isActive ? 'var(--color-virtual)' : 'var(--border-color)'}`,
  color: 'var(--text-main)',
  borderRadius: '0.5rem',
  cursor: 'pointer',
  transition: 'var(--transition-smooth)',
  textAlign: 'left'
});
