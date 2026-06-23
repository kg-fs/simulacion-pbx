import React from 'react';
import { Settings, RefreshCw, BarChart2, Radio } from 'lucide-react';

export default function ConfigPanel({
  dialPlanExternal,
  setDialPlanExternal,
  codec,
  setCodec,
  latency,
  setLatency,
  packetLoss,
  setPacketLoss,
  callState
}) {
  const getCodecInfo = (selectedCodec) => {
    switch (selectedCodec) {
      case 'Opus':
        return 'Alta fidelidad (HD Voice), bitrate dinámico (6-510 kbps). El estándar actual de internet (WebRTC).';
      case 'G.711':
        return 'Sin compresión (64 kbps). Calidad telefónica tradicional digital. Alta fidelidad pero alto consumo de red.';
      case 'G.729':
        return 'Alta compresión (8 kbps). Excelente para redes congestionadas o enlaces WAN limitados, pero sacrifica fidelidad.';
      default:
        return '';
    }
  };

  return (
    <div className="panel">
      <h2 className="panel-title physical">
        <Settings size={20} /> Configuración de Sistemas e Enrutamiento
      </h2>

      <div className="input-group" style={{ marginBottom: '1.25rem' }}>
        <span className="input-label" style={{ fontWeight: '600', color: 'var(--text-main)' }}>
          Enrutamiento de Llamadas Externas (Dial Plan):
        </span>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '0.5rem' }}>
          <label className="toggle-container">
            <div className="toggle-label">
              <span style={{ fontSize: '0.9rem', fontWeight: '500' }}>Troncal SIP Virtual (Internet)</span>
              <span className="toggle-desc">
                Las llamadas de teléfonos físicos viajan por el Gateway hacia la Planta Virtual para salir por VoIP. <strong>(Ahorro de costos)</strong>.
              </span>
            </div>
            <div className="switch">
              <input
                type="radio"
                name="dialPlan"
                checked={dialPlanExternal === 'SIP_TRUNK'}
                onChange={() => setDialPlanExternal('SIP_TRUNK')}
                disabled={callState !== 'IDLE'}
                style={{ opacity: 1, position: 'absolute', width: '100%', height: '100%', cursor: 'pointer' }}
              />
            </div>
          </label>

          <label className="toggle-container">
            <div className="toggle-label">
              <span style={{ fontSize: '0.9rem', fontWeight: '500' }}>Líneas Físicas PSTN (Cobre/E1)</span>
              <span className="toggle-desc">
                Las llamadas de softphones virtuales se redirigen a través de la red local hacia la planta física para salir por cables analógicos. <strong>(Modo Fallback / Tradicional)</strong>.
              </span>
            </div>
            <div className="switch">
              <input
                type="radio"
                name="dialPlan"
                checked={dialPlanExternal === 'PHYSICAL_PSTN'}
                onChange={() => setDialPlanExternal('PHYSICAL_PSTN')}
                disabled={callState !== 'IDLE'}
                style={{ opacity: 1, position: 'absolute', width: '100%', height: '100%', cursor: 'pointer' }}
              />
            </div>
          </label>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '0.5rem' }}>
        <div className="input-group">
          <label className="input-label" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <Radio size={14} /> Códec de Audio:
          </label>
          <select
            className="select-custom"
            value={codec}
            onChange={(e) => setCodec(e.target.value)}
            disabled={callState !== 'IDLE'}
          >
            <option value="Opus">Opus (HD / VoIP Moderna)</option>
            <option value="G.711">G.711 (µ-law/a-law - Estándar PBX)</option>
            <option value="G.729">G.729 (Compresión Extrema)</option>
          </select>
        </div>

        <div className="input-group">
          <label className="input-label" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
            <BarChart2 size={14} /> Latencia Simulada:
          </label>
          <select
            className="select-custom"
            value={latency}
            onChange={(e) => setLatency(Number(e.target.value))}
            disabled={callState !== 'IDLE'}
          >
            <option value={20}>20 ms (Fibra Óptica / LAN)</option>
            <option value={150}>150 ms (Internet / Enlace WAN)</option>
            <option value={400}>400 ms (Conexión Satelital / Congestionada)</option>
          </select>
        </div>
      </div>

      <div className="input-group" style={{ marginTop: '0.5rem' }}>
        <label className="input-label">Pérdida de Paquetes Simulada:</label>
        <select
          className="select-custom"
          value={packetLoss}
          onChange={(e) => setPacketLoss(e.target.value)}
          disabled={callState !== 'IDLE'}
        >
          <option value="0%">0% (Red Óptima / Sin cortes)</option>
          <option value="2%">2% (Red Normal / Cortes imperceptibles)</option>
          <option value="15%">15% (Señal Inestable / Robotización en audio)</option>
        </select>
      </div>

      <div
        style={{
          marginTop: '1.25rem',
          padding: '0.85rem',
          backgroundColor: 'rgba(255, 255, 255, 0.02)',
          border: '1px solid var(--border-color)',
          borderRadius: '0.5rem',
          fontSize: '0.8rem'
        }}
      >
        <p style={{ color: 'var(--text-secondary)', lineHeight: '1.4' }}>
          <strong>Códec seleccionado:</strong> {getCodecInfo(codec)}
        </p>
        {latency > 150 && (
          <p style={{ color: 'var(--color-physical)', marginTop: '0.4rem', fontWeight: '500' }}>
            ⚠️ Advertencia: Una latencia mayor a 150ms dificulta la conversación fluida (efecto de eco o solapamiento).
          </p>
        )}
        {packetLoss === '15%' && (
          <p style={{ color: 'var(--color-danger)', marginTop: '0.4rem', fontWeight: '500' }}>
            🚨 Alerta: 15% de pérdida de paquetes causará desconexiones auditivas (pérdida de sílabas completas en RTP).
          </p>
        )}
      </div>
    </div>
  );
}
