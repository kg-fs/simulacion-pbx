import React, { useState, useEffect, useRef } from 'react';
import { Terminal, Trash2, ShieldAlert, Eye, EyeOff } from 'lucide-react';

export default function SipConsole({ logs, onClearLogs }) {
  const [hideRtp, setHideRtp] = useState(false);
  const consoleBodyRef = useRef(null);

  useEffect(() => {
    if (consoleBodyRef.current) {
      consoleBodyRef.current.scrollTop = consoleBodyRef.current.scrollHeight;
    }
  }, [logs]);

  const filteredLogs = hideRtp ? logs.filter(log => log.type !== 'rtp') : logs;

  return (
    <div className="panel" style={{ flex: 1 }}>
      <h2 className="panel-title virtual">
        <Terminal size={20} /> Consola de Señalización SIP (RFC 3261)
      </h2>

      <div className="console-wrapper">
        <div className="console-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={dotStyle('#ef4444')} />
            <span style={dotStyle('#eab308')} />
            <span style={dotStyle('#22c55e')} />
            <span style={{ fontSize: '0.75rem', marginLeft: '0.5rem', opacity: 0.7 }}>sip-debugger@enterprise-voice:~$</span>
          </div>
          
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button
              onClick={() => setHideRtp(!hideRtp)}
              style={actionButtonStyle}
              title={hideRtp ? "Mostrar tráfico RTP" : "Ocultar tráfico RTP"}
            >
              {hideRtp ? <Eye size={14} /> : <EyeOff size={14} />}
              <span style={{ fontSize: '0.7rem' }}>{hideRtp ? "Mostrar RTP" : "Ocultar RTP"}</span>
            </button>
            <button
              onClick={onClearLogs}
              style={actionButtonStyle}
              title="Limpiar consola"
            >
              <Trash2 size={14} />
              <span style={{ fontSize: '0.7rem' }}>Limpiar</span>
            </button>
          </div>
        </div>

        <div className="console-body" ref={consoleBodyRef}>
          {filteredLogs.length === 0 ? (
            <div style={emptyConsoleStyle}>
              <Terminal size={32} style={{ marginBottom: '0.75rem', opacity: 0.2 }} />
              <p style={{ fontSize: '0.85rem', opacity: 0.4 }}>Esperando señalización telefónica...</p>
              <p style={{ fontSize: '0.75rem', opacity: 0.3, marginTop: '0.25rem' }}>
                Inicie una llamada para ver los mensajes SIP (INVITE, TRYING, RINGING, OK) y paquetes RTP de audio en tiempo real.
              </p>
            </div>
          ) : (
            filteredLogs.map((log, index) => (
              <div
                key={index}
                className={`console-line ${log.type}`}
              >
                <span style={logTimeStyle}>{log.time}</span>
                <span>{log.text}</span>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="explanation-card">
        <p>
          <strong>¿Qué es la señalización SIP?</strong> El protocolo SIP (Session Initiation Protocol) se encarga de crear, modificar y finalizar sesiones multimedia (llamadas de voz). El audio real viaja codificado a través de paquetes <strong>RTP (Real-time Transport Protocol)</strong> por canales separados una vez establecida la conexión.
        </p>
      </div>
    </div>
  );
}

const dotStyle = (color) => ({
  width: '8px',
  height: '8px',
  borderRadius: '50%',
  backgroundColor: color
});

const actionButtonStyle = {
  background: 'rgba(255, 255, 255, 0.05)',
  border: '1px solid rgba(255, 255, 255, 0.08)',
  color: 'var(--text-secondary)',
  padding: '0.25rem 0.5rem',
  borderRadius: '0.25rem',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: '0.25rem',
  transition: 'var(--transition-smooth)'
};

const emptyConsoleStyle = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  height: '100%',
  textAlign: 'center',
  padding: '1.5rem'
};

const logTimeStyle = {
  color: 'var(--text-muted)',
  marginRight: '0.75rem',
  fontSize: '0.75rem',
  userSelect: 'none'
};
