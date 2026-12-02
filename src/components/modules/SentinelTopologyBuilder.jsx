// src/components/modules/SentinelTopologyBuilder.jsx
import React, { useState, useRef, useMemo } from 'react';
import {
  Monitor, Server, Shield, Wifi, Router, Terminal,
  ZoomIn, ZoomOut, Plus, Download, CheckCircle2, Building2,
  X, Radio, PawPrint, Search, Cpu, FileCode2, UserCheck,
  ShieldAlert, Move, Layers, Lock, Database, PhoneCall,
  Maximize2, Minimize2, ChevronDown, ChevronUp, Save, History
} from 'lucide-react';

const DEVICE_META = {
  ROUTER: { label: 'Core / Edge Router', icon: Router, color: 'text-cyan-400', border: 'border-cyan-500/50 bg-[#081726]', badge: 'RT' },
  FIREWALL: { label: 'Firewall ZBPF / IPS', icon: Shield, color: 'text-purple-400', border: 'border-purple-500/50 bg-[#170e29]', badge: 'FW' },
  SWITCH: { label: 'Switch L2/L3 PoE', icon: Server, color: 'text-sky-400', border: 'border-sky-500/40 bg-[#091526]', badge: 'SW' },
  DB_SERVER: { label: 'Servidor Base de Datos', icon: Database, color: 'text-amber-400', border: 'border-amber-500/50 bg-[#1c1508]', badge: 'DB' },
  ERP_SERVER: { label: 'Servidor App / Core / SAN', icon: Server, color: 'text-emerald-300', border: 'border-emerald-500/50 bg-[#091d19]', badge: 'SRV' },
  PROXY: { label: 'Servidor Proxy / WAF', icon: ShieldAlert, color: 'text-indigo-300', border: 'border-indigo-500/50 bg-[#10132e]', badge: 'PRX' },
  VOIP_PBX: { label: 'Central VoIP / Call Center', icon: PhoneCall, color: 'text-teal-300', border: 'border-teal-500/50 bg-[#071c1b]', badge: 'PBX' },
  WIFI_AP: { label: 'Access Point Wi-Fi', icon: Wifi, color: 'text-emerald-400', border: 'border-emerald-500/40 bg-[#081b18]', badge: 'AP' },
  WORKSTATION: { label: 'Estación / Caja / ATM', icon: Monitor, color: 'text-slate-200', border: 'border-slate-700 bg-[#0b1120]', badge: 'WS' },
  BEARTRAP: { label: 'BearTrap / Canary', icon: PawPrint, color: 'text-fuchsia-400', border: 'border-fuchsia-500/60 bg-[#1d0d29]', badge: 'TRP' },
  TARPIT: { label: 'Tarpit Engine', icon: Lock, color: 'text-rose-400', border: 'border-rose-500/60 bg-[#210b12]', badge: 'TAR' }
};

const BG_THEMES = {
  GRID: {
    label: 'Cuadrícula Técnica',
    style: {
      backgroundColor: '#070b14',
      backgroundImage:
        'linear-gradient(to right, rgba(56, 189, 248, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(56, 189, 248, 0.08) 1px, transparent 1px)',
      backgroundSize: '26px 26px'
    }
  },
  BLUEPRINT: {
    label: 'Blueprint NOC',
    style: {
      backgroundColor: '#061224',
      backgroundImage:
        'linear-gradient(to right, rgba(14, 165, 233, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(14, 165, 233, 0.14) 1px, transparent 1px)',
      backgroundSize: '38px 38px'
    }
  },
  DOTS: {
    label: 'Matriz Puntos',
    style: {
      backgroundColor: '#080c16',
      backgroundImage: 'radial-gradient(rgba(148, 163, 184, 0.24) 1px, transparent 1px)',
      backgroundSize: '18px 18px'
    }
  },
  DARK: {
    label: 'Oscuro Puro',
    style: { backgroundColor: '#060911' }
  }
};

const FLOW_SERIES = [
  { t: '00:00', normal: 25, tarpit: 8 },
  { t: '04:00', normal: 35, tarpit: 18 },
  { t: '08:00', normal: 52, tarpit: 45 },
  { t: '12:00', normal: 44, tarpit: 22 },
  { t: '16:00', normal: 78, tarpit: 65 },
  { t: '20:00', normal: 58, tarpit: 34 },
  { t: '23:59', normal: 40, tarpit: 15 }
];

// 3 SUCURSALES COMPLETAS Y DISTINTAS PARA BANCO BHD LEÓN + TOPOLOGÍA BANRESERVAS
const INITIAL_TOPOLOGIES = {
  'Banco BHD León': {
    plan: 'Arquitectura Multi-Sucursal Tier-III · BGP + ZBPF + Clúster DB',
    tarpitSockets: 142,
    tarpitMax: 500,
    trustedClientStaff: [
      { id: 'EXT-01', name: 'Ing. Marcos Valenzuela', role: 'Oficial Seguridad BHD', scope: 'Lectura Topología & Logs' }
    ],
    branches: {
      'SUC-01: Matriz & Data Center': {
        description: 'Núcleo Central, Alta Disponibilidad DB, Almacenamiento SAN y Proxy WAF',
        nodes: [
          { id: 'BH-MTZ-RT01', label: 'BH-MTZ-RT01', type: 'ROUTER', ip: '10.10.0.1', mac: '00:1E:BD:01:00:01', os: 'Cisco IOS-XE 17.12', firewall: 'BH-MTZ-FW01', ports: 'Te0/0/0 (ISP Claro), Te0/0/1 (Core)', storage: '256 GB NVMe', lastSeen: 'En línea', user: 'NOC Central', status: 'CLEAN', x: 35, y: 11 },
          { id: 'BH-MTZ-RT02', label: 'BH-MTZ-RT02', type: 'ROUTER', ip: '10.10.0.2', mac: '00:1E:BD:01:00:02', os: 'Cisco IOS-XE 17.12', firewall: 'BH-MTZ-FW02', ports: 'Te0/0/0 (ISP Altice), Te0/0/1 (Core)', storage: '256 GB NVMe', lastSeen: 'En línea', user: 'NOC Central', status: 'CLEAN', x: 65, y: 11 },
          { id: 'BH-MTZ-FW01', label: 'BH-MTZ-FW01', type: 'FIREWALL', ip: '10.10.1.1', mac: '00:09:0F:01:00:01', os: 'FortiOS 7.4.5 HA-Master', firewall: 'ZBPF + IPS Activo', ports: 'Port1-8 (INSPECCIÓN DPI)', storage: '512 GB SSD', lastSeen: 'En línea', user: 'Ciberseguridad', status: 'CLEAN', x: 35, y: 27 },
          { id: 'BH-MTZ-FW02', label: 'BH-MTZ-FW02', type: 'FIREWALL', ip: '10.10.1.2', mac: '00:09:0F:01:00:02', os: 'FortiOS 7.4.5 HA-Slave', firewall: 'ZBPF + IPS Failover', ports: 'Port1-8 (HA Sync)', storage: '512 GB SSD', lastSeen: 'En línea', user: 'Ciberseguridad', status: 'CLEAN', x: 65, y: 27 },
          { id: 'BH-MTZ-SW01', label: 'BH-MTZ-SW01', type: 'SWITCH', ip: '10.10.2.1', mac: '00:24:97:01:00:01', os: 'Catalyst 9500 Core', firewall: 'BH-MTZ-FW01', ports: '48x 10GbE SFP+', storage: '128 GB', lastSeen: 'En línea', user: 'Infraestructura', status: 'CLEAN', x: 25, y: 45 },
          { id: 'BH-MTZ-PRX01', label: 'BH-MTZ-PRX01', type: 'PROXY', ip: '10.10.3.10', mac: '02:00:0C:01:00:10', os: 'NGINX Plus + WAF', firewall: 'BH-MTZ-FW01', ports: 'TCP/443, TCP/8443 (TLS 1.3)', storage: '512 GB NVMe', lastSeen: 'En línea', user: 'Banca Digital', status: 'CLEAN', x: 50, y: 45 },
          { id: 'BH-MTZ-SW02', label: 'BH-MTZ-SW02', type: 'SWITCH', ip: '10.10.2.2', mac: '00:24:97:01:00:02', os: 'Catalyst 9500 Core', firewall: 'BH-MTZ-FW02', ports: '48x 10GbE SFP+', storage: '128 GB', lastSeen: 'En línea', user: 'Infraestructura', status: 'CLEAN', x: 75, y: 45 },
          { id: 'BH-MTZ-APP01', label: 'BH-MTZ-APP01', type: 'ERP_SERVER', ip: '10.10.10.20', mac: '02:00:0C:01:10:20', os: 'RHEL 9.4 Core Bancario', firewall: 'BH-MTZ-FW01 + SELinux', ports: 'TCP/8080, TCP/443', storage: '2 TB NVMe', lastSeen: 'En línea', user: 'Core Transaccional', status: 'CLEAN', x: 22, y: 66, verified: true },
          { id: 'BH-MTZ-DB01', label: 'BH-MTZ-DB01', type: 'DB_SERVER', ip: '10.10.20.10', mac: '02:00:0C:01:20:10', os: 'Oracle Exadata / PG16', firewall: 'Microsegmentación VLAN 20', ports: 'TCP/1521, TCP/5432', storage: '16 TB RAID-10', lastSeen: 'En línea', user: 'DBA Master', status: 'CLEAN', x: 40, y: 66, verified: true },
          { id: 'BH-MTZ-DB02', label: 'BH-MTZ-DB02', type: 'DB_SERVER', ip: '10.10.20.11', mac: '02:00:0C:01:20:11', os: 'PostgreSQL 16 Replica', firewall: 'Microsegmentación VLAN 20', ports: 'TCP/5432 (Sync WAL)', storage: '16 TB RAID-10', lastSeen: 'En línea', user: 'DBA Replica', status: 'CLEAN', x: 58, y: 66, verified: true },
          { id: 'BH-MTZ-SAN01', label: 'BH-MTZ-SAN01', type: 'ERP_SERVER', ip: '10.10.30.50', mac: '02:00:0C:01:30:50', os: 'NetApp ONTAP Storage', firewall: 'FibreChannel + IPSec', ports: 'iSCSI/3260, NFS/2049', storage: '64 TB All-Flash', lastSeen: 'En línea', user: 'Bóveda Backups', status: 'CLEAN', x: 78, y: 66, verified: true },
          { id: 'BH-MTZ-TES01', label: 'BH-MTZ-TES01', type: 'WORKSTATION', ip: '10.10.40.11', mac: 'D4:BE:D9:01:40:11', os: 'Windows 11 Pro 24H2', firewall: 'EDR + Sentinel Agent', ports: 'TCP/443 (Token HSM)', storage: '512 GB SSD', lastSeen: 'Ahora mismo', user: 'Tesorería Mesa 1', status: 'CLEAN', x: 14, y: 87 },
          { id: 'BH-MTZ-TES02', label: 'BH-MTZ-TES02', type: 'WORKSTATION', ip: '10.10.40.12', mac: 'D4:BE:D9:01:40:12', os: 'Windows 11 Pro 24H2', firewall: 'EDR + Sentinel Agent', ports: 'TCP/443 (SWIFT)', storage: '512 GB SSD', lastSeen: 'Ahora mismo', user: 'Transferencias Int.', status: 'CLEAN', x: 32, y: 87 },
          { id: 'BH-MTZ-CUM01', label: 'BH-MTZ-CUM01', type: 'WORKSTATION', ip: '10.10.40.13', mac: 'D4:BE:D9:01:40:13', os: 'Windows 11 Pro 24H2', firewall: 'EDR + DLP Estricto', ports: 'TCP/443', storage: '512 GB SSD', lastSeen: 'Ahora mismo', user: 'Cumplimiento / AML', status: 'CLEAN', x: 50, y: 87 },
          { id: 'BH-MTZ-AUD01', label: 'BH-MTZ-AUD01', type: 'WORKSTATION', ip: '10.10.40.14', mac: 'D4:BE:D9:01:40:14', os: 'Ubuntu Desktop 24.04', firewall: 'UFW + Sentinel Agent', ports: 'TCP/22 (Bastion)', storage: '1 TB NVMe', lastSeen: 'Ahora mismo', user: 'Auditoría Interna', status: 'CLEAN', x: 68, y: 87 },
          { id: 'BH-MTZ-TRP01', label: 'BH-MTZ-TRP01', type: 'BEARTRAP', ip: '10.10.250.99', mac: 'DE:AD:BE:EF:01:99', os: 'Sentinel Deception v4', firewall: 'VLAN 999 Aislada', ports: 'TCP/2222, TCP/1433', storage: '256 GB', lastSeen: 'Activo', user: 'Señuelo DB Falsa', status: 'CLEAN', x: 86, y: 87, trapCount: 64 }
        ],
        links: [
          { id: 'M1', from: 'BH-MTZ-RT01', to: 'BH-MTZ-RT02', status: 'CLEAN', badge: 'BGP-HSRP' },
          { id: 'M2', from: 'BH-MTZ-RT01', to: 'BH-MTZ-FW01', status: 'CLEAN' },
          { id: 'M3', from: 'BH-MTZ-RT02', to: 'BH-MTZ-FW02', status: 'CLEAN' },
          { id: 'M4', from: 'BH-MTZ-FW01', to: 'BH-MTZ-FW02', status: 'PURPLE', badge: 'HA-Sync' },
          { id: 'M5', from: 'BH-MTZ-FW01', to: 'BH-MTZ-SW01', status: 'CLEAN' },
          { id: 'M6', from: 'BH-MTZ-FW01', to: 'BH-MTZ-PRX01', status: 'GREEN' },
          { id: 'M7', from: 'BH-MTZ-FW02', to: 'BH-MTZ-SW02', status: 'CLEAN' },
          { id: 'M8', from: 'BH-MTZ-SW01', to: 'BH-MTZ-APP01', status: 'GREEN' },
          { id: 'M9', from: 'BH-MTZ-SW01', to: 'BH-MTZ-DB01', status: 'GREEN' },
          { id: 'M10', from: 'BH-MTZ-PRX01', to: 'BH-MTZ-APP01', status: 'CLEAN' },
          { id: 'M11', from: 'BH-MTZ-DB01', to: 'BH-MTZ-DB02', status: 'PURPLE', badge: 'WAL-Sync' },
          { id: 'M12', from: 'BH-MTZ-SW02', to: 'BH-MTZ-DB02', status: 'GREEN' },
          { id: 'M13', from: 'BH-MTZ-SW02', to: 'BH-MTZ-SAN01', status: 'GREEN' },
          { id: 'M14', from: 'BH-MTZ-SW01', to: 'BH-MTZ-TES01', status: 'CLEAN' },
          { id: 'M15', from: 'BH-MTZ-SW01', to: 'BH-MTZ-TES02', status: 'CLEAN' },
          { id: 'M16', from: 'BH-MTZ-SW02', to: 'BH-MTZ-CUM01', status: 'CLEAN' },
          { id: 'M17', from: 'BH-MTZ-SW02', to: 'BH-MTZ-AUD01', status: 'CLEAN' },
          { id: 'M18', from: 'BH-MTZ-FW02', to: 'BH-MTZ-TRP01', status: 'PURPLE' }
        ]
      },
      'SUC-02: Hub Norte & Call Center': {
        description: 'Operaciones Regionales Santiago, Telefonía VoIP Masiva, Proxy Caché y 6 Estaciones',
        nodes: [
          { id: 'BH-NRT-RT01', label: 'BH-NRT-RT01', type: 'ROUTER', ip: '10.20.0.1', mac: '00:1E:BD:02:00:01', os: 'Cisco ISR 4451 SD-WAN', firewall: 'BH-NRT-FW01', ports: 'Gi0/0/0 (MPLS), Gi0/0/1 (Fibra)', storage: '128 GB', lastSeen: 'En línea', user: 'NOC Norte', status: 'CLEAN', x: 50, y: 12 },
          { id: 'BH-NRT-FW01', label: 'BH-NRT-FW01', type: 'FIREWALL', ip: '10.20.1.1', mac: '00:09:0F:02:00:01', os: 'FortiGate 200F', firewall: 'ZBPF + QoS Voz', ports: 'Port1-12 (DPI + SIP ALG)', storage: '256 GB', lastSeen: 'En línea', user: 'Seguridad Norte', status: 'CLEAN', x: 50, y: 29 },
          { id: 'BH-NRT-PBX01', label: 'BH-NRT-PBX01', type: 'VOIP_PBX', ip: '10.20.10.5', mac: '02:00:0C:02:10:05', os: 'Asterisk / CUCM Cluster', firewall: 'BH-NRT-FW01 (VLAN Voz)', ports: 'UDP/5060 (SIP), UDP/10000-20000', storage: '1 TB SSD', lastSeen: 'En línea', user: 'Call Center 120 Agentes', status: 'CLEAN', x: 22, y: 47, verified: true },
          { id: 'BH-NRT-SW01', label: 'BH-NRT-SW01', type: 'SWITCH', ip: '10.20.2.1', mac: '00:24:97:02:00:01', os: 'Catalyst 9300 48P-PoE+', firewall: '802.1X + Voice VLAN', ports: '48x PoE+ (Teléfonos + PC)', storage: '64 GB', lastSeen: 'En línea', user: 'Piso 1 Atención', status: 'CLEAN', x: 42, y: 47 },
          { id: 'BH-NRT-SW02', label: 'BH-NRT-SW02', type: 'SWITCH', ip: '10.20.2.2', mac: '00:24:97:02:00:02', os: 'Catalyst 9300 48P-PoE+', firewall: '802.1X + Port-Security', ports: '48x PoE+ (Oficiales)', storage: '64 GB', lastSeen: 'En línea', user: 'Piso 2 Negocios', status: 'CLEAN', x: 62, y: 47 },
          { id: 'BH-NRT-PRX01', label: 'BH-NRT-PRX01', type: 'PROXY', ip: '10.20.10.8', mac: '02:00:0C:02:10:08', os: 'Squid / Zscaler Connector', firewall: 'BH-NRT-FW01', ports: 'TCP/3128, TCP/443', storage: '512 GB NVMe', lastSeen: 'En línea', user: 'Filtrado Web Regional', status: 'CLEAN', x: 82, y: 47 },
          { id: 'BH-NRT-AP01', label: 'BH-NRT-AP01', type: 'WIFI_AP', ip: '10.20.50.1', mac: '00:18:0A:02:50:01', os: 'Cisco Meraki MR46', firewall: 'WPA3-Enterprise', ports: 'Radio 5GHz/6GHz', storage: '32 GB', lastSeen: 'En línea', user: 'Wi-Fi Corporativo Norte', status: 'CLEAN', x: 14, y: 74 },
          { id: 'BH-NRT-CC01', label: 'BH-NRT-CC01', type: 'WORKSTATION', ip: '10.20.30.11', mac: 'D4:BE:D9:02:30:11', os: 'Windows 11 Pro + Softphone', firewall: 'EDR + Sentinel Agent', ports: 'UDP/5060, TCP/443', storage: '256 GB SSD', lastSeen: 'Ahora mismo', user: 'Agente Call Center 01', status: 'CLEAN', x: 28, y: 74 },
          { id: 'BH-NRT-CC02', label: 'BH-NRT-CC02', type: 'WORKSTATION', ip: '10.20.30.12', mac: 'D4:BE:D9:02:30:12', os: 'Windows 11 Pro + Softphone', firewall: 'EDR + Sentinel Agent', ports: 'UDP/5060, TCP/443', storage: '256 GB SSD', lastSeen: 'Ahora mismo', user: 'Agente Call Center 02', status: 'CLEAN', x: 42, y: 74 },
          { id: 'BH-NRT-OFI01', label: 'BH-NRT-OFI01', type: 'WORKSTATION', ip: '10.20.30.21', mac: 'D4:BE:D9:02:30:21', os: 'Windows 11 Pro', firewall: 'EDR + Sentinel Agent', ports: 'TCP/443', storage: '512 GB SSD', lastSeen: 'Ahora mismo', user: 'Oficial PyMEs 01', status: 'CLEAN', x: 56, y: 74 },
          { id: 'BH-NRT-OFI02', label: 'BH-NRT-OFI02', type: 'WORKSTATION', ip: '10.20.30.22', mac: 'D4:BE:D9:02:30:22', os: 'Windows 11 Pro', firewall: 'EDR + Sentinel Agent', ports: 'TCP/443', storage: '512 GB SSD', lastSeen: 'Ahora mismo', user: 'Oficial Hipotecario', status: 'CLEAN', x: 70, y: 74 },
          { id: 'BH-NRT-GER01', label: 'BH-NRT-GER01', type: 'WORKSTATION', ip: '10.20.30.30', mac: 'D4:BE:D9:02:30:30', os: 'macOS Sequoia 15.1', firewall: 'Sentinel Agent + FileVault', ports: 'TCP/443', storage: '1 TB SSD', lastSeen: 'Ahora mismo', user: 'Gerencia Regional Norte', status: 'CLEAN', x: 85, y: 74 }
        ],
        links: [
          { id: 'N1', from: 'BH-NRT-RT01', to: 'BH-NRT-FW01', status: 'CLEAN', badge: 'SD-WAN' },
          { id: 'N2', from: 'BH-NRT-FW01', to: 'BH-NRT-PBX01', status: 'GREEN', badge: 'QoS-VoIP' },
          { id: 'N3', from: 'BH-NRT-FW01', to: 'BH-NRT-SW01', status: 'CLEAN' },
          { id: 'N4', from: 'BH-NRT-FW01', to: 'BH-NRT-SW02', status: 'CLEAN' },
          { id: 'N5', from: 'BH-NRT-FW01', to: 'BH-NRT-PRX01', status: 'PURPLE' },
          { id: 'N6', from: 'BH-NRT-SW01', to: 'BH-NRT-AP01', status: 'GREEN' },
          { id: 'N7', from: 'BH-NRT-SW01', to: 'BH-NRT-CC01', status: 'CLEAN' },
          { id: 'N8', from: 'BH-NRT-SW01', to: 'BH-NRT-CC02', status: 'CLEAN' },
          { id: 'N9', from: 'BH-NRT-SW02', to: 'BH-NRT-OFI01', status: 'CLEAN' },
          { id: 'N10', from: 'BH-NRT-SW02', to: 'BH-NRT-OFI02', status: 'CLEAN' },
          { id: 'N11', from: 'BH-NRT-SW02', to: 'BH-NRT-GER01', status: 'CLEAN' }
        ]
      },
      'SUC-03: Agencia Comercial & Deception': {
        description: 'Cajas Rápidas, Cajeros ATM, Servidor POS Local y Perímetro BearTrap/Tarpit',
        nodes: [
          { id: 'BH-EXP-RT01', label: 'BH-EXP-RT01', type: 'ROUTER', ip: '10.30.0.1', mac: '00:1E:BD:03:00:01', os: 'Cisco 1121X LTE-Backup', firewall: 'BH-EXP-FW01', ports: 'Gi0/0/0 (Fibra), Cellular0/2/0', storage: '64 GB', lastSeen: 'En línea', user: 'Agencia Comercial', status: 'CLEAN', x: 50, y: 12 },
          { id: 'BH-EXP-FW01', label: 'BH-EXP-FW01', type: 'FIREWALL', ip: '10.30.1.1', mac: '00:09:0F:03:00:01', os: 'FortiGate 80F Microseg', firewall: 'PCI-ATM + IPS', ports: 'Port1-6 (ZBPF)', storage: '128 GB', lastSeen: 'En línea', user: 'Seguridad Sucursales', status: 'CLEAN', x: 50, y: 30 },
          { id: 'BH-EXP-POS01', label: 'BH-EXP-POS01', type: 'ERP_SERVER', ip: '10.30.10.5', mac: '02:00:0C:03:10:05', os: 'Ubuntu 24.04 Branch Cache', firewall: 'BH-EXP-FW01', ports: 'TCP/443, TCP/8443', storage: '512 GB SSD', lastSeen: 'En línea', user: 'Servidor Local Cajas', status: 'CLEAN', x: 25, y: 50, verified: true },
          { id: 'BH-EXP-SW01', label: 'BH-EXP-SW01', type: 'SWITCH', ip: '10.30.2.1', mac: '00:24:97:03:00:01', os: 'Catalyst 2960-X', firewall: 'MAC-Auth + Port-Sec', ports: '24x GbE', storage: '32 GB', lastSeen: 'En línea', user: 'Switch Piso Agencia', status: 'CLEAN', x: 50, y: 50 },
          { id: 'BH-EXP-TRP01', label: 'BH-EXP-TRP01', type: 'BEARTRAP', ip: '10.30.250.10', mac: 'DE:AD:BE:EF:03:10', os: 'Sentinel BearTrap v4', firewall: 'VLAN 999 Cuarentena', ports: 'TCP/22, TCP/3389, SMB/445', storage: '128 GB', lastSeen: 'Activo', user: 'Señuelo Agencia', status: 'CLEAN', x: 76, y: 50, trapCount: 78 },
          { id: 'BH-EXP-ATM01', label: 'BH-EXP-ATM01', type: 'WORKSTATION', ip: '10.30.40.1', mac: 'D4:BE:D9:03:40:01', os: 'Windows 10 IoT Enterprise', firewall: 'TLS 1.3 + BitLocker', ports: 'TCP/443 (Red ATH)', storage: '256 GB SSD', lastSeen: 'Ahora mismo', user: 'Cajero ATM Lobby 1', status: 'CLEAN', x: 16, y: 78 },
          { id: 'BH-EXP-CAJ01', label: 'BH-EXP-CAJ01', type: 'WORKSTATION', ip: '10.30.30.11', mac: 'D4:BE:D9:03:30:11', os: 'Windows 11 Pro', firewall: 'EDR + Sentinel Agent', ports: 'TCP/443', storage: '256 GB SSD', lastSeen: 'Ahora mismo', user: 'Ventanilla Caja 01', status: 'CLEAN', x: 34, y: 78 },
          { id: 'BH-EXP-CAJ02', label: 'BH-EXP-CAJ02', type: 'WORKSTATION', ip: '10.30.30.12', mac: 'D4:BE:D9:03:30:12', os: 'Windows 11 Pro', firewall: 'EDR + Sentinel Agent', ports: 'TCP/443', storage: '256 GB SSD', lastSeen: 'Ahora mismo', user: 'Ventanilla Caja 02', status: 'CLEAN', x: 52, y: 78 },
          { id: 'BH-EXP-TAR01', label: 'BH-EXP-TAR01', type: 'TARPIT', ip: '10.30.250.22', mac: 'DE:AD:BE:EF:03:22', os: 'Sentinel Tarpit Daemon', firewall: 'Contención TCP Lenta', ports: 'TCP/2222, TCP/8080', storage: '128 GB', lastSeen: 'En línea', user: 'Tarpit Perimetral', status: 'CLEAN', x: 76, y: 78 }
        ],
        links: [
          { id: 'E1', from: 'BH-EXP-RT01', to: 'BH-EXP-FW01', status: 'CLEAN', badge: 'IPsec-VPN' },
          { id: 'E2', from: 'BH-EXP-FW01', to: 'BH-EXP-POS01', status: 'GREEN' },
          { id: 'E3', from: 'BH-EXP-FW01', to: 'BH-EXP-SW01', status: 'CLEAN' },
          { id: 'E4', from: 'BH-EXP-FW01', to: 'BH-EXP-TRP01', status: 'PURPLE' },
          { id: 'E5', from: 'BH-EXP-SW01', to: 'BH-EXP-ATM01', status: 'GREEN', badge: 'PCI-TLS' },
          { id: 'E6', from: 'BH-EXP-SW01', to: 'BH-EXP-CAJ01', status: 'CLEAN' },
          { id: 'E7', from: 'BH-EXP-SW01', to: 'BH-EXP-CAJ02', status: 'CLEAN' },
          { id: 'E8', from: 'BH-EXP-TRP01', to: 'BH-EXP-TAR01', status: 'PURPLE', badge: 'Tarpitted' }
        ]
      }
    }
  },
  'Banreservas Corporativo': {
    plan: 'Red Bancaria Nacional · Alta Disponibilidad + Cifrado HSM',
    tarpitSockets: 89,
    tarpitMax: 400,
    trustedClientStaff: [],
    branches: {
      'SUC-01: Torre Principal': {
        description: 'Backbone Principal Banreservas + Clúster Core',
        nodes: [
          { id: 'BR-MTZ-RT01', label: 'BR-MTZ-RT01', type: 'ROUTER', ip: '172.20.0.1', mac: '00:1E:BD:99:00:01', os: 'Cisco ASR 9000', firewall: 'BR-MTZ-FW01', ports: '100GbE Core', storage: '512 GB', lastSeen: 'En línea', user: 'NOC Banreservas', status: 'CLEAN', x: 45, y: 18 },
          { id: 'BR-MTZ-FW01', label: 'BR-MTZ-FW01', type: 'FIREWALL', ip: '172.20.1.1', mac: '00:09:0F:99:00:01', os: 'Palo Alto PA-5450', firewall: 'App-ID + Threat Prevention', ports: 'DPI 100G', storage: '1 TB', lastSeen: 'En línea', user: 'SOC Banreservas', status: 'CLEAN', x: 45, y: 42 },
          { id: 'BR-MTZ-DB01', label: 'BR-MTZ-DB01', type: 'DB_SERVER', ip: '172.20.10.10', mac: '02:00:0C:99:10:10', os: 'IBM Db2 / Oracle RAC', firewall: 'BR-MTZ-FW01', ports: 'TCP/50000, TCP/1521', storage: '32 TB SAN', lastSeen: 'En línea', user: 'Core Financiero', status: 'CLEAN', x: 30, y: 70, verified: true },
          { id: 'BR-MTZ-APP01', label: 'BR-MTZ-APP01', type: 'ERP_SERVER', ip: '172.20.10.20', mac: '02:00:0C:99:10:20', os: 'RHEL 9 Enterprise', firewall: 'BR-MTZ-FW01', ports: 'TCP/443', storage: '4 TB NVMe', lastSeen: 'En línea', user: 'TuBanco Empresas', status: 'CLEAN', x: 60, y: 70, verified: true }
        ],
        links: [
          { id: 'BR1', from: 'BR-MTZ-RT01', to: 'BR-MTZ-FW01', status: 'CLEAN' },
          { id: 'BR2', from: 'BR-MTZ-FW01', to: 'BR-MTZ-DB01', status: 'GREEN' },
          { id: 'BR3', from: 'BR-MTZ-FW01', to: 'BR-MTZ-APP01', status: 'GREEN' }
        ]
      }
    }
  }
};

function buildSmartCablePath(nA, nB) {
  const x1 = nA.x;
  const y1 = nA.y - 1.2;
  const x2 = nB.x;
  const y2 = nB.y - 1.2;
  const dx = Math.abs(x2 - x1);
  const dy = Math.abs(y2 - y1);
  if (dx > 18 && dy > 12) {
    const cx = (x1 + x2) / 2;
    const cy = Math.min(y1, y2) + dy * 0.25;
    return `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
  }
  return `M ${x1} ${y1} L ${x2} ${y2}`;
}

export const SentinelTopologyBuilder = ({ onInspectDeviceWireshark, onDispatchAdminAlert }) => {
  const [topologies, setTopologies] = useState(INITIAL_TOPOLOGIES);
  const [selectedClient, setSelectedClient] = useState('Banco BHD León');
  const currentTopo = topologies[selectedClient] || Object.values(topologies)[0];
  const branchNames = Object.keys(currentTopo.branches || {});
  const [selectedBranch, setSelectedBranch] = useState(branchNames[0]);

  const activeBranchData =
    currentTopo.branches[selectedBranch] || currentTopo.branches[branchNames[0]];

  const [selectedNodeId, setSelectedNodeId] = useState(activeBranchData?.nodes[0]?.id || 'BH-MTZ-RT01');
  const [bgTheme, setBgTheme] = useState('GRID');
  const [isExpandedCanvas, setIsExpandedCanvas] = useState(false);

  // Botones retraíbles (colapsados por defecto para mantener el mapa limpio)
  const [showBranchesDrawer, setShowBranchesDrawer] = useState(false);
  const [showBgDrawer, setShowBgDrawer] = useState(false);
  const [showCreateDrawer, setShowCreateDrawer] = useState(false);

  // Panning & Zoom
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanningMap, setIsPanningMap] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  const canvasRef = useRef(null);
  const [draggingNodeId, setDraggingNodeId] = useState(null);

  // Modales
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [clientSearch, setClientSearch] = useState('');
  const [installerModalNode, setInstallerModalNode] = useState(null);
  const [remoteInspectModal, setRemoteInspectModal] = useState(false);

  // Creación de dispositivo
  const [newDevType, setNewDevType] = useState('ROUTER');
  const [newDevName, setNewDevName] = useState('');
  const [newDevIp, setNewDevIp] = useState('10.10.50.15');
  const [newDevFirewall, setNewDevFirewall] = useState('BH-MTZ-FW01 (ZBPF)');

  // Terminal por dispositivo y Backups de configuración
  const [cliLinesByNode, setCliLinesByNode] = useState({});
  const [cliCmd, setCliCmd] = useState('');
  const [configBackups, setConfigBackups] = useState([
    {
      id: 'CFG-001',
      nodeId: 'BH-MTZ-RT01',
      timestamp: '2026-11-30 08:15 AM',
      author: 'Wellington Pérez',
      summary: 'BGP Dual-ISP + ACL ZBPF v4.2',
      raw: 'version 17.12\nhostname BH-MTZ-RT01\nrouter bgp 65001\n neighbor 200.88.14.2 remote-as 28118\n!'
    },
    {
      id: 'CFG-002',
      nodeId: 'BH-MTZ-FW01',
      timestamp: '2026-11-30 09:40 AM',
      author: 'Sentinel Auto-Backup',
      summary: 'Políticas IPS + Bloqueo Puertos No Autorizados',
      raw: 'config firewall policy\n edit 1\n  set name "Banca_Core_Strict"\n  set action accept\n next\nend'
    }
  ]);

  // Consentimiento firmado & empleados externos
  const [consentSigner, setConsentSigner] = useState('');
  const [consentScope, setConsentScope] = useState('Inspección de procesos activos (ps/top) y auditoría de archivos del servicio');
  const [consentMode, setConsentMode] = useState('ADMINISTRADOR_TITANIUM');
  const [consentActive, setConsentActive] = useState(false);
  const [extStaffName, setExtStaffName] = useState('');
  const [extStaffRole, setExtStaffRole] = useState('');
  const [topologyAlertBanner, setTopologyAlertBanner] = useState(null);

  const visibleNodes = activeBranchData?.nodes || [];
  const visibleLinks = activeBranchData?.links || [];
  const selectedNode = visibleNodes.find((n) => n.id === selectedNodeId) || visibleNodes[0];

  const connectedNeighbors = useMemo(() => {
    if (!selectedNode) return [];
    return visibleLinks
      .filter((l) => l.from === selectedNode.id || l.to === selectedNode.id)
      .map((l) => {
        const peerId = l.from === selectedNode.id ? l.to : l.from;
        const peerNode = visibleNodes.find((n) => n.id === peerId);
        return peerNode ? { linkId: l.id, status: l.status, peer: peerNode } : null;
      })
      .filter(Boolean);
  }, [visibleLinks, visibleNodes, selectedNode]);

  const activeNodeCliLines = useMemo(() => {
    if (!selectedNode) return [];
    return (
      cliLinesByNode[selectedNode.id] || [
        `${selectedNode.label.toLowerCase()}# show version`,
        `OS: ${selectedNode.os} | IP: ${selectedNode.ip} | FW: ${selectedNode.firewall}`,
        `${selectedNode.label.toLowerCase()}# show security status -> [OK] Integridad verificada`
      ]
    );
  }, [cliLinesByNode, selectedNode]);

  const handleCanvasMouseDown = (e) => {
    if (e.target === e.currentTarget || e.target.dataset?.pannable === 'true') {
      setIsPanningMap(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleMouseMoveCanvas = (e) => {
    if (isPanningMap) {
      setPan({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
      return;
    }
    if (!draggingNodeId || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const relX = Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100));
    const relY = Math.max(7, Math.min(93, ((e.clientY - rect.top) / rect.height) * 100));

    setTopologies((prev) => ({
      ...prev,
      [selectedClient]: {
        ...prev[selectedClient],
        branches: {
          ...prev[selectedClient].branches,
          [selectedBranch]: {
            ...prev[selectedClient].branches[selectedBranch],
            nodes: prev[selectedClient].branches[selectedBranch].nodes.map((n) =>
              n.id === draggingNodeId ? { ...n, x: Number(relX.toFixed(1)), y: Number(relY.toFixed(1)) } : n
            )
          }
        }
      }
    }));
  };

  const handleToggleNodeSecurity = (statusVal) => {
    if (!selectedNode) return;
    setTopologies((prev) => ({
      ...prev,
      [selectedClient]: {
        ...prev[selectedClient],
        branches: {
          ...prev[selectedClient].branches,
          [selectedBranch]: {
            ...prev[selectedClient].branches[selectedBranch],
            nodes: prev[selectedClient].branches[selectedBranch].nodes.map((n) =>
              n.id === selectedNode.id ? { ...n, status: statusVal } : n
            ),
            links: prev[selectedClient].branches[selectedBranch].links.map((l) =>
              l.from === selectedNode.id || l.to === selectedNode.id
                ? { ...l, status: statusVal === 'VULNERADO' ? 'RED' : 'GREEN' }
                : l
            )
          }
        }
      }
    }));

    if (statusVal === 'VULNERADO') {
      const attackerIp =
        selectedNode.type === 'BEARTRAP' || selectedNode.type === 'TARPIT'
          ? '185.220.101.44 (Capturada en Señuelo)'
          : '';
      const msg = attackerIp
        ? `Dispositivo ${selectedNode.label} (${selectedNode.ip}) vulnerado en ${selectedBranch}. IP atrapada: ${attackerIp}.`
        : `ALERTA DE AUDITORÍA: ${selectedNode.label} (${selectedNode.ip}) marcado VULNERADO forzosamente sin IP atacante capturada. Enviado a Administración.`;
      setTopologyAlertBanner(msg);
      if (onDispatchAdminAlert) {
        onDispatchAdminAlert({
          title: `Vulneración en ${selectedBranch}: ${selectedNode.label}`,
          clientName: selectedClient,
          severity: 'Crítica',
          ipCaptured: attackerIp || 'SIN IP (Vulneración Forzada Sin Evidencia)',
          detail: msg
        });
      }
    } else {
      setTopologyAlertBanner(null);
    }
  };

  const handleCreateCustomDevice = (e) => {
    e.preventDefault();
    const idx = visibleNodes.length + 1;
    const prefix = selectedClient.slice(0, 2).toUpperCase();
    const badge = DEVICE_META[newDevType]?.badge || 'DEV';
    const label = newDevName.trim() || `${prefix}-NEW-${badge}0${idx}`;
    const newId = `DEV-${Date.now().toString().slice(-4)}`;
    const anchorNode = visibleNodes.find((n) => n.type === 'SWITCH' || n.type === 'FIREWALL') || visibleNodes[0];

    const newNode = {
      id: newId,
      label,
      type: newDevType,
      ip: newDevIp.trim() || `10.10.90.${10 + idx}`,
      mac: `00:24:97:88:CC:${10 + idx}`,
      os:
        newDevType === 'ROUTER'
          ? 'Cisco IOS-XE 17.12'
          : newDevType === 'FIREWALL'
          ? 'FortiOS 7.4.5 ZBPF'
          : newDevType === 'DB_SERVER'
          ? 'PostgreSQL 16 HA Cluster'
          : 'Windows 11 / Linux Hardened',
      firewall: newDevFirewall.trim() || 'FW-PERIMETER-01',
      ports: 'TCP/443, TCP/22 (Auditado)',
      storage: '512 GB NVMe',
      lastSeen: 'Pendiente instalar agente',
      user: 'Provisionado SOC',
      status: 'CLEAN',
      x: 50,
      y: 50
    };

    setTopologies((prev) => ({
      ...prev,
      [selectedClient]: {
        ...prev[selectedClient],
        branches: {
          ...prev[selectedClient].branches,
          [selectedBranch]: {
            ...prev[selectedClient].branches[selectedBranch],
            nodes: [...prev[selectedClient].branches[selectedBranch].nodes, newNode],
            links: anchorNode
              ? [...prev[selectedClient].branches[selectedBranch].links, { id: `L-${newId}`, from: anchorNode.id, to: newId, status: 'CLEAN' }]
              : prev[selectedClient].branches[selectedBranch].links
          }
        }
      }
    }));

    setNewDevName('');
    setSelectedNodeId(newId);
    setShowCreateDrawer(false);
    setInstallerModalNode(newNode);
  };

  const handleRunDeviceCli = (e) => {
    e.preventDefault();
    if (!cliCmd.trim() || !selectedNode) return;
    const cmd = cliCmd.trim();
    let reply = `[OK] ${selectedNode.label}: '${cmd}' ejecutado en ${selectedNode.os}.`;
    if (cmd.includes('run') || cmd.includes('conf')) {
      reply = `hostname ${selectedNode.label} | ip address ${selectedNode.ip} | firewall: ${selectedNode.firewall} | ports: ${selectedNode.ports}`;
    } else if (cmd.includes('port') || cmd.includes('int')) {
      reply = `Interfaces activas (${selectedNode.label}): ${selectedNode.ports} | Enlaces: ${connectedNeighbors.length} UP`;
    } else if (cmd.includes('ps')) {
      reply = `PID 1102 sentinel-agent (OK) | PID 1409 core-service (OK) | 0 procesos sospechosos`;
    }

    setCliLinesByNode((prev) => ({
      ...prev,
      [selectedNode.id]: [...activeNodeCliLines.slice(-6), `${selectedNode.label.toLowerCase()}# ${cmd}`, reply]
    }));
    setCliCmd('');
  };

  const handleCreateConfigBackup = () => {
    if (!selectedNode) return;
    const newBkp = {
      id: `CFG-${Date.now().toString().slice(-4)}`,
      nodeId: selectedNode.id,
      timestamp: new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }),
      author: 'Administrador SOC',
      summary: `Snapshot ${selectedNode.label} (${selectedNode.os})`,
      raw: `! BACKUP CONFIGURACIÓN TITANIUM SENTINEL\n! Dispositivo: ${selectedNode.label} (${selectedNode.ip})\n! OS: ${selectedNode.os} | Firewall: ${selectedNode.firewall}\n! Puertos: ${selectedNode.ports}\nhostname ${selectedNode.label}\nip address ${selectedNode.ip}\nsecurity-level strict\nend`
    };
    setConfigBackups((prev) => [newBkp, ...prev]);
  };

  const handleDownloadBackup = (bkp) => {
    const blob = new Blob([bkp.raw], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${bkp.nodeId}_${bkp.id}.cfg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const generateAgentInstallerData = (node) => {
    const token = `STN-${node.id}-${Math.abs(node.ip.split('.').reduce((a, b) => a + Number(b || 0), 77))}`;
    return {
      code: token,
      platform: `${DEVICE_META[node.type]?.label || 'Dispositivo'} (${node.os})`,
      filename: `sentinel_agent_${node.id}.sh`,
      script: `#!/bin/bash\n# TITANIUM SENTINEL PROVISIONING AGENT\n# Dispositivo: ${node.label} | IP: ${node.ip} | Token: ${token}\ncurl -sSL https://soc.titanium.do/enroll.sh | sudo bash -s -- --token="${token}" --fw="${node.firewall}"\n`
    };
  };

  const handleDownloadInstaller = (node) => {
    const info = generateAgentInstallerData(node);
    const blob = new Blob([info.script], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = info.filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleActivateConsent = (e) => {
    e.preventDefault();
    if (!consentSigner.trim()) return;
    setConsentActive(true);
    if (onDispatchAdminAlert) {
      onDispatchAdminAlert({
        title: `Notificación de Inspección Remota · ${selectedNode?.label}`,
        clientName: selectedClient,
        severity: 'Media',
        ipCaptured: selectedNode?.ip || 'N/A',
        detail: `Notificación enviada al usuario: ${consentMode === 'ADMINISTRADOR_TITANIUM' ? 'Administrador Titanium' : 'Empleado Autorizado Cliente'} inició auditoría autorizada por ${consentSigner} (${consentScope}).`
      });
    }
  };

  const handleAddTrustedStaff = (e) => {
    e.preventDefault();
    if (!extStaffName.trim()) return;
    setTopologies((prev) => ({
      ...prev,
      [selectedClient]: {
        ...prev[selectedClient],
        trustedClientStaff: [
          ...(prev[selectedClient].trustedClientStaff || []),
          {
            id: `EXT-${Date.now().toString().slice(-3)}`,
            name: extStaffName.trim(),
            role: extStaffRole.trim() || 'Operador Autorizado',
            scope: 'Acceso Limitado · Solo Topología de su Empresa'
          }
        ]
      }
    }));
    setExtStaffName('');
    setExtStaffRole('');
  };

  const getCableColor = (st) => {
    if (st === 'RED') return '#ef4444';
    if (st === 'GREEN') return '#10b981';
    if (st === 'PURPLE') return '#a855f7';
    return '#38bdf8';
  };

  const filteredClientNames = Object.keys(topologies).filter((name) =>
    name.toLowerCase().includes(clientSearch.toLowerCase())
  );

  const nodeBackups = configBackups.filter((b) => b.nodeId === selectedNode?.id);

  return (
    <div className={`space-y-3 text-xs select-none ${isExpandedCanvas ? 'fixed inset-0 z-50 bg-slate-950 p-4 overflow-y-auto' : ''}`}>
      {topologyAlertBanner && (
        <div className="bg-rose-950/90 border border-rose-500 text-rose-200 px-4 py-2.5 rounded-xl flex items-center justify-between gap-2 animate-pulse">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
            <span className="font-semibold">{topologyAlertBanner}</span>
          </div>
          <button onClick={() => setTopologyAlertBanner(null)} className="text-rose-300 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* BARRA SUPERIOR COMPACTA CON BOTONES RETRAÍBLES */}
      <div className="bg-slate-900/95 border border-slate-800 rounded-2xl px-4 py-2.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {/* Selector Cliente */}
            <button
              type="button"
              onClick={() => setClientModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-sky-500/40 text-white font-extrabold flex items-center gap-2 transition"
            >
              <Building2 className="w-3.5 h-3.5 text-sky-400" />
              <span>{selectedClient}</span>
              <span className="text-[10px] text-sky-400">▼</span>
            </button>

            {/* Botón Retraíble: Sucursales */}
            <button
              type="button"
              onClick={() => setShowBranchesDrawer((v) => !v)}
              className={`px-3 py-1.5 rounded-xl border font-bold flex items-center gap-1.5 transition ${
                showBranchesDrawer
                  ? 'bg-sky-500/20 border-sky-500/50 text-sky-300'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <span>Sucursal: {selectedBranch}</span>
              {showBranchesDrawer ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {/* Botón Retraíble: Fondos */}
            <button
              type="button"
              onClick={() => setShowBgDrawer((v) => !v)}
              className={`px-3 py-1.5 rounded-xl border font-bold flex items-center gap-1.5 transition ${
                showBgDrawer
                  ? 'bg-indigo-500/20 border-indigo-500/50 text-indigo-300'
                  : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-indigo-400" />
              <span>Fondo</span>
              {showBgDrawer ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Botón Retraíble: Nuevo Dispositivo */}
            <button
              type="button"
              onClick={() => setShowCreateDrawer((v) => !v)}
              className="px-3 py-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold flex items-center gap-1 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nuevo Dispositivo</span>
              {showCreateDrawer ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {/* Botón Agrandar / Pantalla Completa */}
            <button
              type="button"
              onClick={() => setIsExpandedCanvas((v) => !v)}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-300 font-bold flex items-center gap-1.5 transition"
              title="Expandir o restaurar vista de topología"
            >
              {isExpandedCanvas ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span>{isExpandedCanvas ? 'Reducir Vista' : 'Agrandar Mapa'}</span>
            </button>
          </div>
        </div>

        {/* DRAWER RETRAÍBLE 1: SUCURSALES */}
        {showBranchesDrawer && (
          <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {branchNames.map((br) => (
                <button
                  key={br}
                  type="button"
                  onClick={() => {
                    setSelectedBranch(br);
                    setSelectedNodeId(currentTopo.branches[br]?.nodes[0]?.id);
                    setShowBranchesDrawer(false);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition ${
                    selectedBranch === br
                      ? 'bg-sky-500 text-slate-950 shadow'
                      : 'bg-slate-950 border border-slate-800 text-slate-300 hover:border-sky-500/40'
                  }`}
                >
                  {br} ({currentTopo.branches[br]?.nodes.length || 0} nodos)
                </button>
              ))}
            </div>
            <span className="text-[11px] text-slate-400">{activeBranchData?.description}</span>
          </div>
        )}

        {/* DRAWER RETRAÍBLE 2: FONDOS DEL LIENZO */}
        {showBgDrawer && (
          <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-slate-400 font-semibold">Estilo de cuadrícula:</span>
            {Object.entries(BG_THEMES).map(([k, cfg]) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setBgTheme(k);
                  setShowBgDrawer(false);
                }}
                className={`px-3 py-1 rounded-xl text-[11px] font-bold border ${
                  bgTheme === k
                    ? 'bg-indigo-500/20 border-indigo-500 text-indigo-300'
                    : 'bg-slate-950 border-slate-800 text-slate-400'
                }`}
              >
                {cfg.label}
              </button>
            ))}
          </div>
        )}

        {/* DRAWER RETRAÍBLE 3: CREAR DISPOSITIVO */}
        {showCreateDrawer && (
          <form onSubmit={handleCreateCustomDevice} className="pt-2 border-t border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-2">
            <select
              value={newDevType}
              onChange={(e) => setNewDevType(e.target.value)}
              className="md:col-span-3 bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-white font-bold"
            >
              {Object.entries(DEVICE_META).map(([key, val]) => (
                <option key={key} value={key}>
                  {val.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={newDevName}
              onChange={(e) => setNewDevName(e.target.value)}
              placeholder="Código Hostname (ej. BH-MTZ-DB03)..."
              className="md:col-span-3 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-white"
            />
            <input
              type="text"
              value={newDevIp}
              onChange={(e) => setNewDevIp(e.target.value)}
              placeholder="IP Gestión"
              className="md:col-span-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-sky-300 font-mono"
            />
            <input
              type="text"
              value={newDevFirewall}
              onChange={(e) => setNewDevFirewall(e.target.value)}
              placeholder="Firewall Asignado"
              className="md:col-span-3 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-purple-300"
            />
            <button type="submit" className="md:col-span-1 bg-emerald-500 text-slate-950 font-extrabold rounded-xl py-1.5">
              Crear
            </button>
          </form>
        )}
      </div>

      {/* GRID PRINCIPAL: LIENZO + DOCK INFERIOR (9 COLS) Y PANEL DERECHO (3 COLS) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5">
        <div className="xl:col-span-9 flex flex-col gap-3.5">
          {/* LIENZO INTERACTIVO */}
          <div
            ref={canvasRef}
            data-pannable="true"
            onMouseDown={handleCanvasMouseDown}
            onMouseMove={handleMouseMoveCanvas}
            onMouseUp={() => {
              setDraggingNodeId(null);
              setIsPanningMap(false);
            }}
            onMouseLeave={() => {
              setDraggingNodeId(null);
              setIsPanningMap(false);
            }}
            style={BG_THEMES[bgTheme]?.style}
            className={`border border-slate-800/90 rounded-2xl relative overflow-hidden shadow-inner cursor-grab active:cursor-grabbing ${
              isExpandedCanvas ? 'h-[640px]' : 'h-[470px]'
            }`}
          >
            {/* Controles Zoom & Reset */}
            <div className="absolute left-3 top-3 z-30 bg-slate-900/95 border border-slate-800 rounded-xl p-1.5 flex flex-col gap-1.5 shadow-xl">
              <button
                type="button"
                onClick={() => {
                  setPan({ x: 0, y: 0 });
                  setZoom(1);
                }}
                title="Centrar Mapa"
                className="p-1.5 rounded-lg bg-sky-500 text-slate-950"
              >
                <Move className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.35, Number((z + 0.08).toFixed(2))))}
                className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.08).toFixed(2))))}
                className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="absolute right-3 top-3 z-30 px-3 py-1 rounded-lg bg-slate-900/90 border border-slate-800 text-[11px] font-semibold text-slate-300">
              {selectedBranch} · {visibleNodes.length} Dispositivos
            </div>

            <div
              data-pannable="true"
              style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: 'center center' }}
              className="w-full h-full relative"
            >
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full absolute inset-0 pointer-events-none z-0">
                {visibleLinks.map((lk) => {
                  const nA = visibleNodes.find((n) => n.id === lk.from);
                  const nB = visibleNodes.find((n) => n.id === lk.to);
                  if (!nA || !nB) return null;
                  return (
                    <path
                      key={lk.id}
                      d={buildSmartCablePath(nA, nB)}
                      fill="none"
                      stroke={getCableColor(lk.status)}
                      strokeWidth={lk.status === 'RED' ? '0.55' : '0.32'}
                      strokeLinecap="round"
                      strokeOpacity="0.9"
                    />
                  );
                })}
              </svg>

              {visibleLinks
                .filter((l) => l.badge)
                .map((lk) => {
                  const nA = visibleNodes.find((n) => n.id === lk.from);
                  const nB = visibleNodes.find((n) => n.id === lk.to);
                  if (!nA || !nB) return null;
                  return (
                    <span
                      key={`bdg-${lk.id}`}
                      style={{ left: `${(nA.x + nB.x) / 2}%`, top: `${(nA.y + nB.y) / 2 - 1.5}%` }}
                      className="-translate-x-1/2 -translate-y-1/2 absolute px-2 py-0.5 rounded-full bg-[#091526] border border-sky-400/60 text-sky-200 font-mono text-[9px] font-bold pointer-events-none z-10"
                    >
                      {lk.badge}
                    </span>
                  );
                })}

              {visibleNodes.map((node) => {
                const meta = DEVICE_META[node.type] || DEVICE_META.ROUTER;
                const IconComp = meta.icon;
                const isSel = selectedNode?.id === node.id;
                const isVuln = node.status === 'VULNERADO';

                return (
                  <div
                    key={node.id}
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      setSelectedNodeId(node.id);
                      setDraggingNodeId(node.id);
                    }}
                    style={{ left: `${node.x}%`, top: `${node.y}%` }}
                    className={`-translate-x-1/2 -translate-y-1/2 absolute flex flex-col items-center cursor-grab active:cursor-grabbing z-20 ${
                      isSel ? 'scale-110 z-30' : ''
                    }`}
                  >
                    {node.trapCount && (
                      <span className="mb-1 px-2 py-0.5 rounded-full bg-fuchsia-600 text-white font-mono text-[9px] font-bold shadow">
                        Trap ({node.trapCount})
                      </span>
                    )}
                    <div
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center relative shadow-lg transition ${
                        isVuln ? 'border-rose-500 bg-rose-950/90' : meta.border
                      } ${isSel ? 'ring-2 ring-white' : ''}`}
                    >
                      <IconComp className={`w-4 h-4 ${isVuln ? 'text-rose-400' : meta.color}`} />
                      {node.verified && (
                        <CheckCircle2 className="w-3 h-3 text-emerald-400 bg-slate-950 rounded-full absolute -top-1 -right-1" />
                      )}
                    </div>
                    <span className="mt-1 px-1.5 py-0.5 rounded bg-slate-950/95 text-[9px] font-mono font-bold text-slate-100 text-center max-w-[110px] leading-tight border border-slate-800/80">
                      {node.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* DOCK INFERIOR RESTAURADO: TERMINAL POR DISPOSITIVO + GRÁFICAS FLOW VS TARPIT + QUARTER PACE */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
            {/* Terminal CLI específica del dispositivo seleccionado */}
            <div className="lg:col-span-5 bg-[#060911] border border-slate-800 rounded-2xl p-3.5 flex flex-col justify-between font-mono">
              <div>
                <div className="flex items-center justify-between border-b border-slate-800 pb-1.5 mb-2">
                  <span className="text-[10px] font-bold text-slate-300 tracking-wider">
                    CLI: {selectedNode?.label}
                  </span>
                  <span className="text-[10px] text-emerald-400">● {selectedNode?.ip}</span>
                </div>
                <div className="space-y-1 text-[10px] text-emerald-400/90 max-h-24 overflow-y-auto">
                  {activeNodeCliLines.map((l, i) => (
                    <div key={i} className="truncate">
                      {l}
                    </div>
                  ))}
                </div>
              </div>
              <form onSubmit={handleRunDeviceCli} className="mt-2 flex items-center gap-1.5 border-t border-slate-800/80 pt-2">
                <span className="text-emerald-400 font-bold">#</span>
                <input
                  type="text"
                  value={cliCmd}
                  onChange={(e) => setCliCmd(e.target.value)}
                  placeholder="show run | show ports | ps aux..."
                  className="flex-1 bg-transparent text-[11px] text-white focus:outline-none"
                />
              </form>
            </div>

            {/* Gráfica Flow: Normal vs Tarpit */}
            <div className="lg:col-span-4 bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white text-[11px]">Flow: Normal vs Tarpit</span>
                <div className="flex items-center gap-2 text-[10px]">
                  <span className="text-sky-400">● Flow</span>
                  <span className="text-indigo-400">● Tarpit</span>
                </div>
              </div>
              <div className="h-24 flex items-end justify-around gap-2 pt-3 border-b border-slate-800 pb-1">
                {FLOW_SERIES.map((pt, i) => (
                  <div key={i} className="flex-1 h-full flex items-end justify-center gap-1">
                    <div style={{ height: `${pt.normal}%` }} className="w-2 bg-sky-500/80 rounded-t" />
                    <div style={{ height: `${pt.tarpit}%` }} className="w-2 bg-indigo-500/80 rounded-t" />
                  </div>
                ))}
              </div>
              <div className="flex justify-between text-[9px] font-mono text-slate-500 pt-1">
                {FLOW_SERIES.map((pt, i) => (
                  <span key={i}>{pt.t}</span>
                ))}
              </div>
            </div>

            {/* Quarter Pace & Next Up */}
            <div className="lg:col-span-3 bg-slate-900/90 border border-slate-800 rounded-2xl p-3.5 flex flex-col justify-between space-y-2">
              <div>
                <span className="text-[10px] text-slate-400 block">Quarter Pace SLA</span>
                <div className="flex items-baseline gap-1.5">
                  <strong className="text-lg font-extrabold text-white font-mono">99.4%</strong>
                  <span className="text-[10px] text-emerald-400">(Óptimo)</span>
                </div>
              </div>
              <div className="border-t border-slate-800 pt-2 space-y-1 text-[10px]">
                <span className="text-slate-400 font-bold block">Next Up</span>
                <div className="text-slate-300 truncate">• Backup Running-Config</div>
                <div className="text-slate-300 truncate">• Auditoría Puertos ZBPF</div>
              </div>
            </div>
          </div>

          {/* TARPIT CAPACITY GAUGE */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl px-4 py-2 flex items-center justify-between gap-4">
            <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider shrink-0">
              TARPIT CAPACITY GAUGE
            </span>
            <div className="flex-1 h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
              <div
                style={{ width: `${(currentTopo.tarpitSockets / currentTopo.tarpitMax) * 100}%` }}
                className="h-full bg-gradient-to-r from-sky-500 to-purple-500 rounded-full"
              />
            </div>
            <span className="text-[11px] font-mono font-bold text-white shrink-0">
              {currentTopo.tarpitSockets}/{currentTopo.tarpitMax} sockets
            </span>
          </div>
        </div>

        {/* COLUMNA DERECHA (3 COLS): ESPECIFICACIONES, BACKUPS DE CONFIGURACIÓN Y CONTROL REMOTO */}
        <div className="xl:col-span-3 bg-slate-900/95 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-3">
          {selectedNode && (
            <>
              <div className="space-y-2.5">
                <div className="border-b border-slate-800 pb-2">
                  <span className="text-[10px] font-mono uppercase text-sky-400 font-bold block">
                    {DEVICE_META[selectedNode.type]?.label || 'Dispositivo'}
                  </span>
                  <h3 className="text-sm font-extrabold text-white truncate">{selectedNode.label}</h3>
                </div>

                <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 space-y-1.5 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-slate-500">IP Gestión:</span>
                    <strong className="font-mono text-white">{selectedNode.ip}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Sistema Op.:</span>
                    <strong className="text-slate-200">{selectedNode.os}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Firewall:</span>
                    <strong className="text-purple-300 truncate max-w-[140px]">{selectedNode.firewall}</strong>
                  </div>
                  <div className="pt-1 border-t border-slate-800">
                    <span className="text-slate-500 block text-[10px]">Puertos / Interfaces:</span>
                    <strong className="font-mono text-amber-300 text-[10px]">{selectedNode.ports}</strong>
                  </div>
                </div>

                {/* Enlaces conectados a este equipo */}
                <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">
                    Conectado a Puertos ({connectedNeighbors.length})
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {connectedNeighbors.map((cn) => (
                      <button
                        key={cn.linkId}
                        type="button"
                        onClick={() => setSelectedNodeId(cn.peer.id)}
                        className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-mono text-sky-300"
                      >
                        {cn.peer.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Estado Integridad */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggleNodeSecurity('CLEAN')}
                    className={`py-1.5 rounded-xl font-extrabold text-[10px] ${
                      selectedNode.status === 'CLEAN'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-950 text-slate-400 border border-slate-800'
                    }`}
                  >
                    CLEAN
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleNodeSecurity('VULNERADO')}
                    className={`py-1.5 rounded-xl font-extrabold text-[10px] ${
                      selectedNode.status === 'VULNERADO'
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-950 text-slate-400 border border-slate-800'
                    }`}
                  >
                    VULNERADO
                  </button>
                </div>

                {/* BACKUPS DE CONFIGURACIÓN (RUNNING-CONFIG) */}
                <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-300 flex items-center gap-1">
                      <History className="w-3 h-3 text-emerald-400" /> Backups Config ({nodeBackups.length})
                    </span>
                    <button
                      type="button"
                      onClick={handleCreateConfigBackup}
                      className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold text-[10px] hover:bg-emerald-500/30 flex items-center gap-1"
                    >
                      <Save className="w-2.5 h-2.5" /> + Backup
                    </button>
                  </div>
                  <div className="space-y-1 max-h-24 overflow-y-auto">
                    {nodeBackups.length === 0 ? (
                      <span className="text-[10px] text-slate-500 block">Sin snapshots aún. Haz clic en + Backup.</span>
                    ) : (
                      nodeBackups.map((b) => (
                        <div key={b.id} className="p-1.5 rounded bg-slate-900 border border-slate-800 flex items-center justify-between gap-1 text-[10px]">
                          <div className="min-w-0">
                            <strong className="text-slate-200 block truncate">{b.summary}</strong>
                            <span className="text-slate-500 font-mono text-[9px]">{b.timestamp}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDownloadBackup(b)}
                            className="p-1 text-sky-400 hover:text-white shrink-0"
                            title="Descargar .cfg"
                          >
                            <Download className="w-3 h-3" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Botones inferiores bien alineados sin iconos pegados al borde */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setInstallerModalNode(selectedNode)}
                  className="w-full py-2 px-3 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/40 text-indigo-300 font-bold text-[11px] flex items-center justify-center gap-2 transition"
                >
                  <FileCode2 className="w-4 h-4 shrink-0" />
                  <span>Generar Instalador Agente</span>
                </button>

                <button
                  type="button"
                  onClick={() => setRemoteInspectModal(true)}
                  className="w-full py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 font-bold text-[11px] flex items-center justify-center gap-2 transition"
                >
                  <Cpu className="w-4 h-4 shrink-0" />
                  <span>Procesos & Consentimiento</span>
                </button>

                {onInspectDeviceWireshark && (
                  <button
                    type="button"
                    onClick={() => onInspectDeviceWireshark(selectedNode.ip)}
                    className="w-full py-2 px-3 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 font-bold text-[11px] flex items-center justify-center gap-2 transition"
                  >
                    <Radio className="w-4 h-4 shrink-0" />
                    <span>Wireshark DPI del Nodo</span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* MODAL BUSCADOR DE CLIENTES */}
      {clientModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
              <h3 className="text-sm font-extrabold text-white">Seleccionar Topología de Cliente</h3>
              <button onClick={() => setClientModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-sky-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={clientSearch}
                onChange={(e) => setClientSearch(e.target.value)}
                placeholder="Buscar cliente..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-white"
              />
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {filteredClientNames.map((cName) => {
                const firstBr = Object.keys(topologies[cName].branches)[0];
                return (
                  <button
                    key={cName}
                    type="button"
                    onClick={() => {
                      setSelectedClient(cName);
                      setSelectedBranch(firstBr);
                      setSelectedNodeId(topologies[cName].branches[firstBr]?.nodes[0]?.id);
                      setClientModalOpen(false);
                    }}
                    className="w-full p-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left flex items-center justify-between"
                  >
                    <div>
                      <strong className="text-white block">{cName}</strong>
                      <span className="text-[11px] text-slate-400">{topologies[cName].plan}</span>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-400">Abrir →</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL GENERADOR DE INSTALADOR */}
      {installerModalNode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4">
          {(() => {
            const inst = generateAgentInstallerData(installerModalNode);
            return (
              <div className="w-full max-w-xl bg-slate-900 border border-indigo-500/40 rounded-2xl p-6 space-y-4 shadow-2xl">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div>
                    <span className="text-[10px] font-mono uppercase text-indigo-400 font-bold">
                      Agente de Enrolamiento Seguro
                    </span>
                    <h3 className="text-base font-extrabold text-white">
                      {installerModalNode.label} ({installerModalNode.ip})
                    </h3>
                  </div>
                  <button onClick={() => setInstallerModalNode(null)} className="text-slate-400 hover:text-white">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-[11px]">
                  <span className="text-slate-400">Código Único:</span>{' '}
                  <strong className="font-mono text-emerald-400">{inst.code}</strong>
                </div>
                <pre className="bg-[#050810] border border-slate-800 rounded-xl p-3.5 font-mono text-[11px] text-emerald-300 overflow-x-auto">
                  {inst.script}
                </pre>
                <div className="flex justify-end gap-2">
                  <button onClick={() => setInstallerModalNode(null)} className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300">
                    Cerrar
                  </button>
                  <button
                    onClick={() => handleDownloadInstaller(installerModalNode)}
                    className="px-4 py-2 rounded-xl bg-indigo-500 text-white font-extrabold flex items-center gap-1.5"
                  >
                    <Download className="w-4 h-4" /> Descargar ({inst.filename})
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* MODAL INSPECCIÓN REMOTA Y EMPLEADOS AUTORIZADOS */}
      {remoteInspectModal && selectedNode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl bg-slate-900 border border-amber-500/40 rounded-2xl p-6 space-y-4 shadow-2xl max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase text-amber-400 font-bold">
                  Control Remoto Auditado & Personal Externo Autorizado
                </span>
                <h3 className="text-base font-extrabold text-white">
                  {selectedNode.label} ({selectedNode.ip})
                </h3>
              </div>
              <button onClick={() => setRemoteInspectModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {!consentActive ? (
              <form onSubmit={handleActivateConsent} className="space-y-3">
                <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 text-amber-200 text-[11px]">
                  Al firmar, se enviará notificación inmediata al usuario del equipo especificando qué procesos/archivos se van a auditar.
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-400 block mb-1">Firmado / Autorizado por *</label>
                    <input
                      type="text"
                      required
                      value={consentSigner}
                      onChange={(e) => setConsentSigner(e.target.value)}
                      placeholder="Nombre y Cargo del Firmante..."
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Operador Ejecutor</label>
                    <select
                      value={consentMode}
                      onChange={(e) => setConsentMode(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white"
                    >
                      <option value="ADMINISTRADOR_TITANIUM">Administrador Titanium Directo</option>
                      <option value="EMPLEADO_CLIENTE">Empleado Autorizado del Cliente</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Alcance Permitido</label>
                  <input
                    type="text"
                    value={consentScope}
                    onChange={(e) => setConsentScope(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sky-300"
                  />
                </div>
                <button type="submit" className="w-full py-2 rounded-xl bg-amber-500 text-slate-950 font-extrabold">
                  Activar Consentimiento y Notificar
                </button>
              </form>
            ) : (
              <div className="bg-[#050810] border border-emerald-500/40 rounded-xl p-3.5 font-mono text-[11px] space-y-1">
                <div className="text-emerald-400 font-bold">✓ SESIÓN AUTORIZADA POR {consentSigner}</div>
                <div className="text-slate-300">PID 1024 | sentinel-agent.service | CPU: 0.4% | Integridad: OK</div>
                <div className="text-slate-300">PID 2190 | core-service-daemon | CPU: 3.1% | Sin archivos anómalos</div>
              </div>
            )}

            {/* Registro de empleados externos de confianza del cliente */}
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1">
                <UserCheck className="w-3.5 h-3.5" /> Empleados de Confianza del Cliente (Acceso Limitado)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(currentTopo.trustedClientStaff || []).map((st) => (
                  <span key={st.id} className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-200">
                    <strong>{st.name}</strong> ({st.role})
                  </span>
                ))}
              </div>
              <form onSubmit={handleAddTrustedStaff} className="flex gap-2">
                <input
                  type="text"
                  value={extStaffName}
                  onChange={(e) => setExtStaffName(e.target.value)}
                  placeholder="Nombre empleado externo..."
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-white"
                />
                <input
                  type="text"
                  value={extStaffRole}
                  onChange={(e) => setExtStaffRole(e.target.value)}
                  placeholder="Cargo"
                  className="w-36 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-slate-300"
                />
                <button type="submit" className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 font-extrabold">
                  + Registrar
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SentinelTopologyBuilder;