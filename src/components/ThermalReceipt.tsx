import React from 'react';
import type { Bill, ShopSettings } from '../types';

interface ThermalReceiptProps {
  bill: Bill | null;
  settings: ShopSettings;
}

export const ThermalReceiptContent: React.FC<{ bill: Bill; settings: ShopSettings }> = ({
  bill,
  settings,
}) => {
  const dt = new Date(bill.createdAt);
  const dateStr = dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timeStr = dt.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  const paperClass =
    settings.printerWidth === '2in'
      ? 'w-[2in] max-w-[2in] box-border text-[9.5px] leading-[1.35] px-[12px] py-[13px] thermal-paper-2in'
      : settings.printerWidth === '58mm'
        ? 'w-[58mm] max-w-[58mm] box-border text-[10.5px] leading-[1.38] px-[13px] py-[14px] thermal-paper-58'
        : 'w-[80mm] max-w-[80mm] box-border text-[12px] leading-[1.42] px-[18px] py-[18px] thermal-paper-80';

  return (
    <div className={`font-mono text-black bg-white mx-auto break-words ${paperClass}`}>
      <div className="text-center">
        <div className="text-[15px] font-bold tracking-wider uppercase">{settings.shopName}</div>
        <div className="text-[10px] mt-0.5">{settings.tagline}</div>
        <div className="text-[10px] mt-0.5">
          {settings.address}, {settings.city}
        </div>
        <div className="text-[10px]">Ph: {settings.phone}</div>
        {settings.gstNumber.trim() && (
          <div className="text-[10px] mt-0.5">GSTIN: {settings.gstNumber.trim()}</div>
        )}
      </div>

      <div className="border-t border-b border-dashed border-black my-2 py-1.5 text-[10px] space-y-0.5">
        <div className="flex justify-between gap-2">
          <span className="font-semibold">{bill.billNumber}</span>
          <span className="font-bold">TOKEN #{bill.tokenNumber}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>{dateStr}</span>
          <span>{timeStr}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>{bill.orderType}</span>
          <span>Paid: {bill.paymentMode}</span>
        </div>
        {bill.customerName && (
          <div className="pt-0.5 truncate">
            Guest: {bill.customerName}
            {bill.customerPhone ? ` (${bill.customerPhone})` : ''}
          </div>
        )}
      </div>

      <table className="w-full text-[10.5px] border-collapse">
        <thead>
          <tr className="border-b border-dashed border-black text-left">
            <th className="py-1 font-bold">Item</th>
            <th className="py-1 font-bold text-center w-8">Qty</th>
            <th className="py-1 font-bold text-right w-14">Amt</th>
          </tr>
        </thead>
        <tbody>
          {bill.items.map((item) => (
            <tr key={`${item.itemId}-${item.name}`} className="align-top">
              <td className="py-1 pr-1">
                <div className="font-medium leading-tight">{item.name}</div>
                {item.qty > 1 && (
                  <div className="text-[9.5px] opacity-75">
                    {settings.currencySymbol}
                    {item.price} each
                  </div>
                )}
              </td>
              <td className="py-1 text-center tabular-nums">{item.qty}</td>
              <td className="py-1 text-right tabular-nums">
                {(item.price * item.qty).toFixed(0)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="border-t border-dashed border-black mt-2 pt-1.5 space-y-0.5 text-[10.5px]">
        <div className="flex justify-between tabular-nums">
          <span>Subtotal</span>
          <span>
            {settings.currencySymbol}
            {bill.subtotal.toFixed(2)}
          </span>
        </div>
        {bill.discountAmount > 0 && (
          <div className="flex justify-between tabular-nums">
            <span>
              Discount{bill.discountType === 'percent' ? ` (${bill.discountValue}%)` : ''}
            </span>
            <span>
              -{settings.currencySymbol}
              {bill.discountAmount.toFixed(2)}
            </span>
          </div>
        )}
        {bill.taxAmount > 0 && (
          <div className="flex justify-between tabular-nums">
            <span>GST ({bill.taxPercent}%)</span>
            <span>
              {settings.currencySymbol}
              {bill.taxAmount.toFixed(2)}
            </span>
          </div>
        )}
        {bill.parcelCharge && bill.parcelCharge > 0 ? (
          <div className="flex justify-between tabular-nums">
            <span>Parcel Charge</span>
            <span>
              {settings.currencySymbol}
              {bill.parcelCharge.toFixed(2)}
            </span>
          </div>
        ) : null}
      </div>

      <div className="border-t-2 border-b-2 border-black my-2 py-1.5 flex justify-between items-center text-[13px] font-bold tabular-nums">
        <span>TOTAL</span>
        <span>
          {settings.currencySymbol}
          {bill.total.toFixed(2)}
        </span>
      </div>

      {bill.note && (
        <div className="text-[10px] mb-2 border-b border-dashed border-black pb-1.5">
          Note: {bill.note}
        </div>
      )}

      <div className="text-center text-[10px] pt-1">
        <div className="font-medium">{settings.receiptFooter}</div>
        <div className="mt-1 opacity-75">Ice &amp; Hot Billing · Thank you</div>
      </div>
    </div>
  );
};

export const ThermalPrintContainer: React.FC<ThermalReceiptProps> = ({ bill, settings }) => {
  return (
    <div id="thermal-print-root" aria-hidden="true">
      {bill && <ThermalReceiptContent bill={bill} settings={settings} />}
    </div>
  );
};
