import type { Bill, ShopSettings } from '../types';
import { formatThermalReceiptText } from './billingMath';

interface USBDeviceLike {
  open: () => Promise<void>;
  selectConfiguration: (configValue: number) => Promise<void>;
  claimInterface: (interfaceNumber: number) => Promise<void>;
  transferOut: (endpointNumber: number, data: BufferSource) => Promise<unknown>;
  configuration: {
    interfaces: {
      interfaceNumber: number;
      alternate: {
        endpoints: { endpointNumber: number; direction: 'in' | 'out' }[];
      };
    }[];
  } | null;
  productName?: string;
}

let connectedUsbDevice: USBDeviceLike | null = null;
let connectedEndpoint = 1;

export function isWebUsbSupported(): boolean {
  return typeof navigator !== 'undefined' && 'usb' in navigator;
}

export function getConnectedPrinterName(): string | null {
  return connectedUsbDevice?.productName || (connectedUsbDevice ? 'USB Thermal Printer' : null);
}

export async function connectUsbThermalPrinter(): Promise<{ ok: boolean; message: string }> {
  if (!isWebUsbSupported()) {
    return {
      ok: false,
      message: 'Direct USB printing requires Chrome or Edge. Standard thermal print dialog will still work on all browsers.',
    };
  }
  try {
    const usb = (navigator as unknown as {
      usb: { requestDevice: (opts: { filters: object[] }) => Promise<USBDeviceLike> };
    }).usb;
    const device = await usb.requestDevice({ filters: [] });
    await device.open();
    if (!device.configuration) {
      await device.selectConfiguration(1);
    }
    const iface = device.configuration?.interfaces[0];
    if (!iface) {
      return { ok: false, message: 'No printable USB interface found on selected device.' };
    }
    await device.claimInterface(iface.interfaceNumber);
    const outEndpoint = iface.alternate.endpoints.find((e) => e.direction === 'out');
    connectedEndpoint = outEndpoint ? outEndpoint.endpointNumber : 1;
    connectedUsbDevice = device;
    return {
      ok: true,
      message: `Connected to ${device.productName || 'USB Thermal Printer'}`,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Printer selection cancelled';
    return { ok: false, message: msg };
  }
}

export function disconnectUsbThermalPrinter(): void {
  connectedUsbDevice = null;
}

export function buildEscPosPayload(bill: Bill, settings: ShopSettings): Uint8Array<ArrayBuffer> {
  const text = formatThermalReceiptText(bill, settings);
  const encoder = new TextEncoder();
  const body = encoder.encode(text);
  // ESC/POS init (1B 40), text payload, partial cut (1D 56 42 00)
  const init = new Uint8Array([0x1b, 0x40]);
  const cut = new Uint8Array([0x0a, 0x0a, 0x1d, 0x56, 0x42, 0x00]);
  const buffer = new ArrayBuffer(init.length + body.length + cut.length);
  const combined = new Uint8Array(buffer);
  combined.set(init, 0);
  combined.set(body, init.length);
  combined.set(cut, init.length + body.length);
  return combined;
}

export async function printBillToThermalPrinter(
  bill: Bill,
  settings: ShopSettings
): Promise<'usb' | 'browser'> {
  if (connectedUsbDevice) {
    try {
      const payload = buildEscPosPayload(bill, settings);
      await connectedUsbDevice.transferOut(connectedEndpoint, payload);
      return 'usb';
    } catch {
      connectedUsbDevice = null;
    }
  }

  // Trigger browser thermal print stylesheet (58mm/80mm continuous slip)
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      setTimeout(() => {
        try {
          window.print();
        } catch {
          // ignore if blocked in headless environment
        }
        resolve();
      }, 120);
    });
  });
  return 'browser';
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
