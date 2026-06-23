import React, { useState, useEffect, useRef } from 'react';
import NetworkTopology from './components/NetworkTopology';
import CallController from './components/CallController';
import SipConsole from './components/SipConsole';
import ConfigPanel from './components/ConfigPanel';
import { useWebAudio } from './hooks/useWebAudio';
import { Smartphone, Shield, Radio, Activity, RefreshCw } from 'lucide-react';

export default function App() {
  const [callState, setCallState] = useState('IDLE');
  const [caller, setCaller] = useState('101');
  const [callee, setCallee] = useState('');
  const [dialedDigits, setDialedDigits] = useState('');
  const [routingPath, setRoutingPath] = useState([]);
  
  const [dialPlanExternal, setDialPlanExternal] = useState('SIP_TRUNK');
  const [codec, setCodec] = useState('Opus');
  const [latency, setLatency] = useState(20);
  const [packetLoss, setPacketLoss] = useState('0%');
  const [callDuration, setCallDuration] = useState(0);
  const [logs, setLogs] = useState([]);

  const timerIntervalRef = useRef(null);
  const rtpIntervalRef = useRef(null);
  const timeoutsRef = useRef([]);

  const audio = useWebAudio();

  const getLogTime = () => {
    const now = new Date();
    const pad = (num) => String(num).padStart(2, '0');
    return `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}.${String(now.getMilliseconds()).padStart(3, '0')}`;
  };

  const addLog = (text, type = 'sip-info') => {
    setLogs(prev => [...prev, { time: getLogTime(), text, type }]);
  };

  const handleClearLogs = () => {
    setLogs([]);
  };

  useEffect(() => {
    return () => {
      clearAllTimers();
      audio.stopAll();
    };
  }, []);

  const clearAllTimers = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (rtpIntervalRef.current) {
      clearInterval(rtpIntervalRef.current);
      rtpIntervalRef.current = null;
    }
    timeoutsRef.current.forEach(clearTimeout);
    timeoutsRef.current = [];
  };

  useEffect(() => {
    if (callState === 'CONNECTED') {
      timerIntervalRef.current = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    } else {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
      if (callState === 'IDLE') {
        setCallDuration(0);
      }
    }
  }, [callState]);

  const calculateRouting = (src, dest) => {
    const isPhysicalSrc = ['101', '102'].includes(src);
    const isVirtualSrc = ['501', '502'].includes(src);
    
    let isPhysicalDest = ['101', '102'].includes(dest);
    let isVirtualDest = ['501', '502'].includes(dest);
    let isExternalDest = false;

    if (dest && !['101', '102', '501', '502'].includes(dest)) {
      isExternalDest = true;
    }

    if (src === 'PSTN_EXT') {
      if (isPhysicalDest) {
        return {
          path: ['PSTN', 'SIP_TRUNK', 'PBX_VIRTUAL', 'VOIP_GATEWAY', 'PBX_PHYSICAL', `EXT_${dest}`],
          type: 'incoming-to-physical',
          desc: 'Llamada externa entrante por Troncal SIP, enrutada por PBX Virtual, convertida por Gateway VoIP hacia PBX Física y Extensiones analógicas.'
        };
      } else if (isVirtualDest) {
        return {
          path: ['PSTN', 'SIP_TRUNK', 'PBX_VIRTUAL', `EXT_${dest}`],
          type: 'incoming-to-virtual',
          desc: 'Llamada externa entrante por Troncal SIP directa a Ext VoIP en la PBX Virtual.'
        };
      } else {
        return { path: [], type: 'invalid', error: 'El origen externo debe marcar una extensión interna válida (101, 102, 501, 502).' };
      }
    }

    if (src === dest) {
      return { path: [], type: 'invalid', error: 'No se puede realizar una llamada a sí mismo.' };
    }

    if (isPhysicalSrc && isPhysicalDest) {
      return {
        path: [`EXT_${src}`, 'PBX_PHYSICAL', `EXT_${dest}`],
        type: 'internal-physical',
        desc: 'Llamada interna analógica directa. Se queda dentro de la PBX Física Local (no pasa por red IP).'
      };
    }

    if (isVirtualSrc && isVirtualDest) {
      return {
        path: [`EXT_${src}`, 'PBX_VIRTUAL', `EXT_${dest}`],
        type: 'internal-virtual',
        desc: 'Llamada interna VoIP (SIP a SIP) en la PBX Virtual. Se gestiona localmente en la nube/red IP.'
      };
    }

    if (isPhysicalSrc && isVirtualDest) {
      return {
        path: [`EXT_${src}`, 'PBX_PHYSICAL', 'VOIP_GATEWAY', 'PBX_VIRTUAL', `EXT_${dest}`],
        type: 'hybrid-to-virtual',
        desc: 'Llamada mixta. Teléfono analógico pasa por la PBX Física, se convierte de analógico/digital a SIP en el VoIP Gateway, viaja por la LAN e ingresa a la PBX Virtual.'
      };
    }

    if (isVirtualSrc && isPhysicalDest) {
      return {
        path: [`EXT_${src}`, 'PBX_VIRTUAL', 'VOIP_GATEWAY', 'PBX_PHYSICAL', `EXT_${dest}`],
        type: 'hybrid-to-physical',
        desc: 'Llamada mixta. Teléfono VoIP en la PBX Virtual viaja por la LAN IP, llega al VoIP Gateway que convierte la señal SIP en analógica, y timbra la PBX Física.'
      };
    }

    if (isExternalDest) {
      if (isPhysicalSrc) {
        if (dialPlanExternal === 'SIP_TRUNK') {
          return {
            path: [`EXT_${src}`, 'PBX_PHYSICAL', 'VOIP_GATEWAY', 'PBX_VIRTUAL', 'SIP_TRUNK', 'PSTN'],
            type: 'external-via-sip',
            desc: 'Enrutamiento Inteligente. La llamada de extensión física va a la PBX Física, viaja por el Gateway a la Planta Virtual y sale por la Troncal SIP de internet. (Ahorro de costos).'
          };
        } else {
          return {
            path: [`EXT_${src}`, 'PBX_PHYSICAL', 'PSTN'],
            type: 'external-via-pstn',
            desc: 'Enrutamiento Tradicional. La llamada de extensión física sale de la PBX Física directamente por los cables analógicos locales de cobre (PSTN).'
          };
        }
      }

      if (isVirtualSrc) {
        if (dialPlanExternal === 'SIP_TRUNK') {
          return {
            path: [`EXT_${src}`, 'PBX_VIRTUAL', 'SIP_TRUNK', 'PSTN'],
            type: 'external-via-sip',
            desc: 'Llamada VoIP nativa saliente. Del Softphone a la PBX Virtual, saliendo directamente por la Troncal SIP a internet.'
          };
        } else {
          return {
            path: [`EXT_${src}`, 'PBX_VIRTUAL', 'VOIP_GATEWAY', 'PBX_PHYSICAL', 'PSTN'],
            type: 'external-via-pstn',
            desc: 'Enrutamiento de Fallback. Extensión virtual en PBX Cloud viaja al Gateway VoIP, se convierte a analógico y se enruta por las líneas físicas locales de la empresa.'
          };
        }
      }
    }

    return { path: [], type: 'invalid', error: 'Número o destino no configurado en el plan de marcado.' };
  };

  const handleInitiateCall = () => {
    if (callState !== 'IDLE') return;

    const route = calculateRouting(caller, callee);

    if (route.type === 'invalid') {
      setCallState('BUSY');
      audio.playBusyTone();
      addLog(`[DIAL ERROR] ${route.error}`, 'sip-error');
      
      const t = setTimeout(() => {
        audio.stopAll();
        setCallState('IDLE');
        setRoutingPath([]);
      }, 3500);
      timeoutsRef.current.push(t);
      return;
    }

    setCallState('DIALING');
    setRoutingPath(route.path);
    handleClearLogs();

    addLog(`--- Iniciando Llamada ---`, 'sip-info');
    addLog(`Origen: ${caller} | Destino: ${callee}`, 'sip-info');
    addLog(`Ruta de Enrutamiento: ${route.path.join(' -> ')}`, 'sip-info');
    addLog(`Explicación: ${route.desc}`, 'sip-info');

    const usesVoip = route.path.includes('PBX_VIRTUAL') || route.path.includes('VOIP_GATEWAY');

    const inviteTime = setTimeout(() => {
      if (usesVoip) {
        addLog(`[SIP REQUEST] OUTGOING INVITE sip:${callee}@enterprise-voice.local SIP/2.0`, 'sip-request');
        addLog(`   Via: SIP/2.0/UDP 192.168.1.50:5060;branch=z9hG4bK-codec-${codec}`, 'sip-request');
        addLog(`   From: "Ext ${caller}" <sip:${caller}@enterprise-voice.local>;tag=9as8d7a`, 'sip-request');
        addLog(`   To: <sip:${callee}@enterprise-voice.local>`, 'sip-request');
        addLog(`   Call-ID: ${Math.random().toString(36).substring(2, 15)}@192.168.1.50`, 'sip-request');
        addLog(`   Contact: <sip:${caller}@192.168.1.50:5060>`, 'sip-request');
        addLog(`   Content-Type: application/sdp (Describiendo Códec ${codec})`, 'sip-request');

        const tryingTime = setTimeout(() => {
          addLog(`[SIP RESPONSE] INCOMING SIP/2.0 100 Trying`, 'sip-response');
        }, 300);
        timeoutsRef.current.push(tryingTime);
      } else {
        addLog(`[PBX DIGITAL] Conmutación interna analógica: Solicitando canal a Ext ${callee}`, 'sip-request');
      }

      const ringTime = setTimeout(() => {
        setCallState('RINGING');
        audio.playRingbackTone();
        
        if (usesVoip) {
          addLog(`[SIP RESPONSE] INCOMING SIP/2.0 180 Ringing`, 'sip-response');
          addLog(`   Contact: <sip:${callee}@192.168.1.60:5060>`, 'sip-response');
        } else {
          addLog(`[PBX DIGITAL] Tono de timbrado enviado a la extensión destino.`, 'sip-response');
        }

        const connectTime = setTimeout(() => {
          setCallState('CONNECTED');
          audio.stopAll();
          audio.playDtmf('*');
          
          if (usesVoip) {
            addLog(`[SIP RESPONSE] INCOMING SIP/2.0 200 OK`, 'sip-response');
            addLog(`   Contact: <sip:${callee}@192.168.1.60:5060>`, 'sip-response');
            addLog(`   Content-Type: application/sdp (Códec ${codec} Aceptado)`, 'sip-response');
            addLog(`[SIP REQUEST] OUTGOING ACK sip:${callee}@192.168.1.60:5060 SIP/2.0`, 'sip-request');
            addLog(`--- Sesión SIP Establecida Correctamente ---`, 'sip-info');
          } else {
            addLog(`[PBX DIGITAL] Bucle analógico cerrado. Extensión contestó.`, 'sip-info');
            addLog(`--- Conexión física establecida ---`, 'sip-info');
          }

          startRtpStream(usesVoip);

        }, 4000);
        timeoutsRef.current.push(connectTime);

      }, 1000);
      timeoutsRef.current.push(ringTime);

    }, 500);
    timeoutsRef.current.push(inviteTime);
  };

  const startRtpStream = (usesVoip) => {
    let packetSeq = 1000;
    
    const sendRtpPacket = () => {
      packetSeq += 50;
      const jitterVal = (Math.random() * (latency * 0.1)).toFixed(1);
      
      if (usesVoip) {
        addLog(
          `[RTP MEDIA] RTP Seq=${packetSeq} | Códec=${codec} | Latencia=${latency}ms | Pérdida=${packetLoss} | Jitter=${jitterVal}ms`,
          'rtp'
        );
      } else {
        addLog(`[RTP MEDIA] Canal físico continuo. Calidad de voz analógica constante (64kbps).`, 'rtp');
      }
    };

    sendRtpPacket();
    rtpIntervalRef.current = setInterval(sendRtpPacket, 3000);
  };

  const handleHangupCall = () => {
    if (callState === 'IDLE') return;

    clearAllTimers();
    audio.stopAll();
    audio.playHangupTone();

    const wasConnected = callState === 'CONNECTED';
    const usesVoip = routingPath.includes('PBX_VIRTUAL') || routingPath.includes('VOIP_GATEWAY');

    setCallState('DISCONNECTED');

    if (wasConnected && usesVoip) {
      addLog(`[SIP REQUEST] OUTGOING BYE sip:${callee}@enterprise-voice.local SIP/2.0`, 'sip-request');
      addLog(`   From: "Ext ${caller}" <sip:${caller}@enterprise-voice.local>;tag=9as8d7a`, 'sip-request');
      addLog(`   To: <sip:${callee}@enterprise-voice.local>`, 'sip-request');
      
      const byeResponseTime = setTimeout(() => {
        addLog(`[SIP RESPONSE] INCOMING SIP/2.0 200 OK`, 'sip-response');
        addLog(`[RTP MEDIA] Canal de Audio RTP Cerrado.`, 'sip-info');
        addLog(`--- Sesión SIP Finalizada (Llamada Terminada) ---`, 'sip-info');
        
        finishHangup();
      }, 800);
      timeoutsRef.current.push(byeResponseTime);
    } else {
      if (wasConnected) {
        addLog(`[PBX DIGITAL] Bucle analógico abierto. Conexión física liberada.`, 'sip-info');
      }
      addLog(`--- Llamada Finalizada ---`, 'sip-info');
      finishHangup();
    }
  };

  const finishHangup = () => {
    const t = setTimeout(() => {
      setCallState('IDLE');
      setRoutingPath([]);
      setDialedDigits('');
      setCallee('');
    }, 800);
    timeoutsRef.current.push(t);
  };

  const formatDuration = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="app-container">
      <header className="header">
        <h1>Simulador VoIP & Telefonía Corporativa Mixta</h1>
        <p>
          Simula de forma interactiva la integración entre una planta telefónica física (analógica) 
          y una planta virtual en la nube (VoIP), visualizando el enrutamiento inteligente (Dial Plan) y la señalización SIP.
        </p>
        <div className="badge-container">
          <span className="badge physical">
            <Radio size={14} /> PBX Física Local (Líneas analógicas)
          </span>
          <span className="badge virtual">
            <Smartphone size={14} /> PBX Virtual / Cloud (Protocolo SIP)
          </span>
        </div>
      </header>

      <div className="dashboard-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <NetworkTopology
            routingPath={routingPath}
            callState={callState}
          />
          
          <div className="hud-status">
            <div className={`hud-indicator ${callState.toLowerCase()}`} />
            <div className="hud-details" style={{ flex: 1 }}>
              <span className="hud-status-text">
                Estado: {callState === 'IDLE' && 'Línea Libre'}
                {callState === 'DIALING' && 'Marcar dígitos...'}
                {callState === 'RINGING' && `Marcando a Ext: ${callee}...`}
                {callState === 'CONNECTED' && `Llamada Activa en curso: Ext ${caller} ⇆ Ext/No ${callee}`}
                {callState === 'DISCONNECTED' && 'Finalizando llamada...'}
                {callState === 'BUSY' && 'Línea Ocupada / Fallo en Dial Plan'}
              </span>
              <span className="hud-time">
                {callState === 'CONNECTED' ? `Duración: ${formatDuration(callDuration)}` : 'Temporizador: --:--'}
              </span>
            </div>
            {callState === 'CONNECTED' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', fontSize: '0.8rem' }}>
                <div>
                  <span style={{ color: 'var(--text-secondary)' }}>Códec:</span>{' '}
                  <span style={{ color: 'var(--color-virtual)', fontWeight: 'bold' }}>{codec}</span>
                </div>
                <div>
                  <span style={{ color: 'var(--text-secondary)' }}>Latencia:</span>{' '}
                  <span style={{ color: 'var(--color-physical)', fontWeight: 'bold' }}>{latency}ms</span>
                </div>
                <div>
                  <span style={{ color: 'var(--text-secondary)' }}>Pérdida:</span>{' '}
                  <span style={{ color: 'var(--color-danger)', fontWeight: 'bold' }}>{packetLoss}</span>
                </div>
              </div>
            )}
          </div>

          <SipConsole
            logs={logs}
            onClearLogs={handleClearLogs}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <CallController
            callState={callState}
            caller={caller}
            setCaller={setCaller}
            callee={callee}
            setCallee={setCallee}
            onInitiateCall={handleInitiateCall}
            onHangupCall={handleHangupCall}
            playDtmf={audio.playDtmf}
            dialedDigits={dialedDigits}
            setDialedDigits={setDialedDigits}
          />

          <ConfigPanel
            dialPlanExternal={dialPlanExternal}
            setDialPlanExternal={setDialPlanExternal}
            codec={codec}
            setCodec={setCodec}
            latency={latency}
            setLatency={setLatency}
            packetLoss={packetLoss}
            setPacketLoss={setPacketLoss}
            callState={callState}
          />
        </div>
      </div>
    </div>
  );
}
