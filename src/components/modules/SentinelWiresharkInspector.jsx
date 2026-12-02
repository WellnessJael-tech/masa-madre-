// src/components/modules/SentinelWiresharkInspector.jsx
import React, { useState, useEffect, useMemo } from 'react';
import {
  Play, Pause, Trash2, ShieldAlert, Layers, Filter
} from 'lucide-react';

const PACKET_TEMPLATES = [
  {
    protocol: 'OSPF',
    srcIp: '172.16.0.1',
    dstIp: '224.0.0.5',
    srcPort: 'N/A',
    dstPort: 'N/A',
    length: 92,
    vlan: 'VLAN 99 (Mgmt)',
    severity: 'ROUTING',
    info: 'Hello Packet (Area 0.0.0.0) - Router ID 1.1.1.1, Auth MD5 Verified',
    layers: {
      frame: 'Frame: 92 bytes on wire (736 bits), Interface: Gi0/0/1 (Core-RT-01)',
      ethernet: 'Ethernet II, Src: Cisco_a1:4b:01 (00:1e:bd:a1:4b:01), Dst: IPv4mcast_05 (01:00:5e:00:00:05)',
      network: 'Internet Protocol Version 4, Src: 172.16.0.1, Dst: 224.0.0.5, TTL: 1, Protocol: OSPF (89)',
      transport: 'Open Shortest Path First v2, Hello Packet, Area: 0.0.0.0, Auth Type: Cryptographic MD5 (2)'
    },
    hex: '01 00 5e 00 00 05 00 1e bd a1 4b 01 08 00 45 c0 00 4e 00 00 00 00 01 59 12 a4 ac 10 00 01 e0 00 00 05 02 01 00 2c 01 01 01 01 00 00 00 00'
  },
  {
    protocol: 'BGP',
    srcIp: '200.88.14.2',
    dstIp: '200.88.14.1',
    srcPort: '179',
    dstPort: '51822',
    length: 85,
    vlan: 'VLAN 10 (WAN-ISP)',
    severity: 'ROUTING',
    info: 'KEEPALIVE Message (AS 65001 -> AS 28118 ISP-Claro)',
    layers: {
      frame: 'Frame: 85 bytes on wire (680 bits), Interface: Te0/1/0 (Routers-WAN)',
      ethernet: 'Ethernet II, Src: Juniper_88:12:0a, Dst: Cisco_a1:4b:02',
      network: 'Internet Protocol Version 4, Src: 200.88.14.2, Dst: 200.88.14.1, TTL: 255',
      transport: 'Transmission Control Protocol, Src Port: 179, Dst Port: 51822 | BGP KEEPALIVE'
    },
    hex: '00 1e bd a1 4b 02 00 05 85 88 12 0a 08 00 45 c0 00 47 4a 11 40 00 ff 06 8b 21 c8 58 0e 02 c8 58 0e 01 00 b3 ca 6e ff ff ff ff ff ff ff ff 00 13 04'
  },
  {
    protocol: 'TLSv1.3',
    srcIp: '172.16.20.45',
    dstIp: '192.168.1.1.24',
    srcPort: '54912',
    dstPort: '443',
    length: 512,
    vlan: 'VLAN 20 (DMZ-ERP)',
    severity: 'NORMAL',
    info: 'Application Data [Encrypted Payload - AES-256-GCM] -> ERP-APP-SERVER',
    layers: {
      frame: 'Frame: 512 bytes on wire (4096 bits), Interface: Gi0/2 (ZBPF-DMZ)',
      ethernet: 'Ethernet II, Src: VMware_44:10:9c, Dst: Fortinet_99:01:22',
      network: 'Internet Protocol Version 4, Src: 172.16.20.45, Dst: 192.168.1.1.24, TTL: 64',
      transport: 'TCP Port 54912 -> 443 [PSH, ACK] | Transport Layer Security v1.3 Application Data'
    },
    hex: '00 09 0f 99 01 22 00 50 56 44 10 9c 08 00 45 00 01 f2 29 b4 40 00 40 06 5e 19 ac 10 14 2d ac 10 64 0a d6 80 01 bb 17 03 03 01 c5 8f 92 a1 3c'
  },
  {
    protocol: 'SSH-TARPIT',
    srcIp: '185.220.101.4',
    dstIp: '172.16.250.22',
    srcPort: '49102',
    dstPort: '22',
    length: 74,
    vlan: 'VLAN 250 (BearTrap)',
    severity: 'ALERT',
    info: '[BEARTRAP TARPIT] Atacante retenido en Firewalls Honeypot SSH (Puerto 22)',
    layers: {
      frame: 'Frame: 74 bytes on wire (592 bits), Interface: Trap0 (FW-HONEYPOT-SSH)',
      ethernet: 'Ethernet II, Src: External_de:ad:be, Dst: Sentinel_Trap_22',
      network: 'Internet Protocol Version 4, Src: 185.220.101.4, Dst: 172.16.250.22, TTL: 51',
      transport: 'TCP Src Port: 49102, Dst Port: 22 [SYN, ACK] Win=64 (Tarpit Slow-Drip Active)'
    },
    hex: '00 1e bd a1 4b 01 de ad be ef 11 22 08 00 45 00 00 3c 99 12 40 00 3f 06 b1 04 b9 dc 65 04 ac 10 fa 16 bf ce 00 16 00 00 00 01 00 00 00 00 a0 02'
  },
  {
    protocol: 'TCP-SYN',
    srcIp: '172.16.40.118',
    dstIp: '172.16.50.11',
    srcPort: '51092',
    dstPort: '22',
    length: 74,
    vlan: 'VLAN 999 (Quarantine)',
    severity: 'ALERT',
    info: '[SOAR ALERT] Movimiento lateral detectado desde CLIENT-WS-02 -> Host aislado',
    layers: {
      frame: 'Frame: 74 bytes on wire (592 bits), Interface: Fa0/14 (Switch-Acceso)',
      ethernet: 'Ethernet II, Src: Unknown_de:ad:be (de:ad:be:ef:11:22), Dst: Cisco_a1:4b:01',
      network: 'Internet Protocol Version 4, Src: 172.16.40.118, Dst: 172.16.50.11, TTL: 63',
      transport: 'TCP Src Port: 51092, Dst Port: 22 [SYN] Win=1024 | IDS Signature: ET SCAN Lateral SSH'
    },
    hex: '00 1e bd a1 4b 01 de ad be ef 11 22 08 00 45 00 00 3c 99 12 40 00 3f 06 b1 04 ac 10 28 76 ac 10 32 0b bf ce 00 16 00 00 00 01 00 00 00 00 a0 02'
  }
];

export const SentinelWiresharkInspector = ({ initialFilter = '', onTriggerSoarQuarantine }) => {
  const [isCapturing, setIsCapturing] = useState(true);
  const [bpfFilter, setBpfFilter] = useState(initialFilter);
  const [packets, setPackets] = useState(() =>
    PACKET_TEMPLATES.map((tpl, i) => ({
      ...tpl,
      no: i + 1,
      time: `0.00${i * 142}15`
    }))
  );
  const [selectedPacketNo, setSelectedPacketNo] = useState(1);

  useEffect(() => {
    setBpfFilter(initialFilter || '');
  }, [initialFilter]);

  useEffect(() => {
    if (!isCapturing) return;
    const interval = setInterval(() => {
      setPackets(prev => {
        const nextNo = (prev[prev.length - 1]?.no || 0) + 1;
        const tpl = PACKET_TEMPLATES[Math.floor(Math.random() * PACKET_TEMPLATES.length)];
        const newPkt = {
          ...tpl,
          no: nextNo,
          time: (nextNo * 0.1384).toFixed(6)
        };
        const updated = [...prev, newPkt];
        return updated.length > 80 ? updated.slice(updated.length - 80) : updated;
      });
    }, 1800);

    return () => clearInterval(interval);
  }, [isCapturing]);

  const filteredPackets = useMemo(() => {
    const q = bpfFilter.toLowerCase().trim();
    if (!q) return packets;
    return packets.filter(p =>
      p.protocol.toLowerCase().includes(q) ||
      p.srcIp.toLowerCase().includes(q) ||
      p.dstIp.toLowerCase().includes(q) ||
      p.info.toLowerCase().includes(q) ||
      p.vlan.toLowerCase().includes(q) ||
      (q === 'alert' && p.severity === 'ALERT')
    );
  }, [packets, bpfFilter]);

  const activePacket = filteredPackets.find(p => p.no === selectedPacketNo) || filteredPackets[filteredPackets.length - 1] || null;

  const getRowStyle = (pkt, isSelected) => {
    if (isSelected) return 'bg-sky-500/30 text-white font-semibold';
    if (pkt.severity === 'ALERT') return 'bg-rose-950/60 text-rose-200 hover:bg-rose-900/50';
    if (pkt.severity === 'ROUTING') return 'bg-purple-950/40 text-purple-200 hover:bg-purple-900/40';
    return 'text-slate-300 hover:bg-slate-800/60';
  };

  return (
    <div className="bg-slate-900/95 border border-slate-800 rounded-2xl overflow-hidden flex flex-col shadow-2xl h-[calc(100vh-185px)] min-h-[500px] text-xs">
      <div className="p-3 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center gap-2.5 shrink-0">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsCapturing(!isCapturing)}
            className={`px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition ${
              isCapturing
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                : 'bg-emerald-500 text-slate-950'
            }`}
          >
            {isCapturing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isCapturing ? 'Pausar Captura' : 'Iniciar Captura'}</span>
          </button>

          <button
            type="button"
            onClick={() => setPackets([])}
            className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Limpiar</span>
          </button>
        </div>

        <div className="relative flex-1 min-w-[240px]">
          <Filter className="w-3.5 h-3.5 text-emerald-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={bpfFilter}
            onChange={(e) => setBpfFilter(e.target.value)}
            placeholder="Filtro BPF (ej. 172.16.0.1, ospf, bgp, ssh-tarpit, alert)..."
            className="w-full bg-slate-900 border border-emerald-500/30 rounded-xl pl-9 pr-3 py-1.5 font-mono text-emerald-300 focus:outline-none focus:border-emerald-400"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { label: 'Todo', val: '' },
            { label: 'Alertas IDS/SOAR', val: 'alert' },
            { label: 'BearTrap SSH', val: 'tarpit' },
            { label: 'OSPF/BGP', val: 'ospf' }
          ].map(chip => (
            <button
              key={chip.label}
              type="button"
              onClick={() => setBpfFilter(chip.val)}
              className={`px-2.5 py-1 rounded-lg font-mono text-[11px] border transition ${
                bpfFilter === chip.val
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 font-bold'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto border-b border-slate-800 font-mono text-[11px]">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-950 text-slate-400 sticky top-0 z-10 border-b border-slate-800">
            <tr>
              <th className="py-2 px-3 w-14">No.</th>
              <th className="py-2 px-3 w-24">Tiempo (s)</th>
              <th className="py-2 px-3 w-36">Origen (Src)</th>
              <th className="py-2 px-3 w-36">Destino (Dst)</th>
              <th className="py-2 px-3 w-24">Protocolo</th>
              <th className="py-2 px-3 w-16">Long.</th>
              <th className="py-2 px-3 w-32">VLAN / Interfaz</th>
              <th className="py-2 px-3">Información Decodificada</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/40">
            {filteredPackets.map(pkt => {
              const isSel = activePacket?.no === pkt.no;
              return (
                <tr
                  key={pkt.no}
                  onClick={() => setSelectedPacketNo(pkt.no)}
                  className={`cursor-pointer transition ${getRowStyle(pkt, isSel)}`}
                >
                  <td className="py-1.5 px-3">{pkt.no}</td>
                  <td className="py-1.5 px-3 text-slate-400">{pkt.time}</td>
                  <td className="py-1.5 px-3">{pkt.srcIp}</td>
                  <td className="py-1.5 px-3">{pkt.dstIp}</td>
                  <td className="py-1.5 px-3 font-bold">{pkt.protocol}</td>
                  <td className="py-1.5 px-3">{pkt.length}</td>
                  <td className="py-1.5 px-3 text-[10px]">{pkt.vlan}</td>
                  <td className="py-1.5 px-3 truncate max-w-md">{pkt.info}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {activePacket && (
        <div className="h-48 shrink-0 grid grid-cols-1 lg:grid-cols-12 bg-slate-950/90 overflow-hidden">
          <div className="lg:col-span-7 p-3.5 border-b lg:border-b-0 lg:border-r border-slate-800 overflow-y-auto space-y-1.5 font-mono text-[11px]">
            <div className="flex items-center justify-between pb-1 border-b border-slate-800">
              <span className="text-sky-400 font-bold flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" /> Disección de Encabezados — Paquete #{activePacket.no}
              </span>
              {activePacket.severity === 'ALERT' && (
                <button
                  type="button"
                  onClick={() => onTriggerSoarQuarantine?.(activePacket)}
                  className="px-2.5 py-0.5 rounded bg-rose-500 hover:bg-rose-400 text-white font-sans font-bold text-[10px] flex items-center gap-1"
                >
                  <ShieldAlert className="w-3 h-3" /> Aislar Host en VLAN 999
                </button>
              )}
            </div>
            <div className="text-slate-300">▸ {activePacket.layers.frame}</div>
            <div className="text-emerald-300">▸ {activePacket.layers.ethernet}</div>
            <div className="text-amber-300">▸ {activePacket.layers.network}</div>
            <div className="text-purple-300">▸ {activePacket.layers.transport}</div>
          </div>

          <div className="lg:col-span-5 p-3.5 overflow-y-auto font-mono text-[11px] bg-slate-950">
            <span className="text-slate-400 font-bold block pb-1 border-b border-slate-800 mb-1.5">
              Volcado Hexadecimal (Payload Raw Bytes)
            </span>
            <p className="text-emerald-400/90 leading-relaxed tracking-wider break-all">
              {activePacket.hex}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default SentinelWiresharkInspector;