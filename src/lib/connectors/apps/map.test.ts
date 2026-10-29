import { describe, expect, it } from "vitest";

import { ga4Rows, razorpay, shopify, tallyLedgers, tallyVouchers, woocommerce, zohoBooks } from "@/lib/connectors/apps/map";

describe("app data mapping", () => {
  it("flattens Shopify orders and line items, without contact details", () => {
    const orders = [
      {
        name: "#1001", created_at: "2026-10-01T10:00:00+05:30", financial_status: "paid", fulfillment_status: null,
        total_price: "1180.00", subtotal_price: "1000.00", total_discounts: "0.00", total_tax: "180.00", currency: "INR",
        email: "a@b.com", source_name: "web",
        total_shipping_price_set: { shop_money: { amount: "0.00" } },
        shipping_address: { city: "Pune", province: "Maharashtra", country: "India", phone: "999" },
        line_items: [{ title: "Shoe", quantity: 2, price: "500.00", sku: "S1", total_discount: "0" }],
      },
    ];
    const t = shopify.orders(orders);
    expect(t.rows[0]).toEqual(["#1001", "2026-10-01T10:00:00+05:30", "paid", "unfulfilled", 1180, 1000, 0, 180, 0, "INR", 2, "web", "Pune", "Maharashtra", "India", "No"]);
    expect(JSON.stringify(t)).not.toContain("a@b.com");
    expect(shopify.order_items(orders).rows[0]).toEqual(["#1001", "2026-10-01T10:00:00+05:30", "Shoe", null, "S1", 2, 500, 1000, 0, "Maharashtra"]);
  });

  it("maps WooCommerce orders", () => {
    const t = woocommerce.orders([{ number: "55", date_created: "2026-10-02T09:00:00", status: "completed", total: "999", discount_total: "0", total_tax: "0", shipping_total: "50", currency: "INR", payment_method_title: "UPI", billing: { city: "Jaipur", state: "RJ", country: "IN", email: "x@y.z" }, line_items: [{ quantity: 1 }] }]);
    expect(t.rows[0]).toEqual(["55", "2026-10-02T09:00:00", "completed", 999, 0, 0, 50, "INR", 1, "UPI", "Jaipur", "RJ", "IN"]);
  });

  it("converts Razorpay paise to rupees and unix times to dates", () => {
    const t = razorpay.payments([{ id: "pay_1", created_at: 1793260800, amount: 50000, currency: "INR", status: "captured", method: "upi", captured: true, fee: 1180, tax: 180, amount_refunded: 0, order_id: "order_1", contact: "+91999" }]);
    expect(t.rows[0].slice(0, 6)).toEqual(["pay_1", "2026-10-29T08:00:00.000Z", 500, "INR", "captured", "upi"]);
    expect(t.rows[0][8]).toBe(11.8);
    expect(JSON.stringify(t)).not.toContain("+91999");
  });

  it("maps Zoho Books invoices", () => {
    expect(zohoBooks.invoices([{ invoice_number: "INV-1", date: "2026-10-01", due_date: "2026-10-15", customer_name: "Acme", status: "paid", total: 5000, balance: 0, currency_code: "INR" }]).rows[0]).toEqual([
      "INV-1", "2026-10-01", "2026-10-15", "Acme", "paid", 5000, 0, "INR", null,
    ]);
  });

  it("reads GA4 reports with YYYYMMDD dates", () => {
    const t = ga4Rows({ rows: [{ dimensionValues: [{ value: "20261028" }, { value: "Organic Search" }], metricValues: [{ value: "120" }, { value: "95" }] }] }, ["Date", "Channel"], ["Sessions", "Users"]);
    expect(t).toEqual({ columns: ["Date", "Channel", "Sessions", "Users"], rows: [["2026-10-28", "Organic Search", 120, 95]] });
  });

  it("parses Tally XML vouchers and ledgers", () => {
    const xml = `<ENVELOPE><BODY><DATA><COLLECTION>
      <VOUCHER REMOTEID="1" VCHTYPE="Sales"><DATE TYPE="Date">20260401</DATE><VOUCHERTYPENAME>Sales</VOUCHERTYPENAME><VOUCHERNUMBER>12</VOUCHERNUMBER><PARTYLEDGERNAME>Sharma &amp; Sons</PARTYLEDGERNAME><AMOUNT>-11800.00</AMOUNT><NARRATION>Being goods sold</NARRATION></VOUCHER>
      <VOUCHER><DATE>20260402</DATE><VOUCHERTYPENAME>Payment</VOUCHERTYPENAME><VOUCHERNUMBER>3</VOUCHERNUMBER><PARTYLEDGERNAME>Rent</PARTYLEDGERNAME><AMOUNT>25,000.00</AMOUNT></VOUCHER>
      <LEDGER NAME="Cash"><PARENT>Cash-in-Hand</PARENT><OPENINGBALANCE>1000</OPENINGBALANCE><CLOSINGBALANCE>-2500.50 Dr</CLOSINGBALANCE></LEDGER>
    </COLLECTION></DATA></BODY></ENVELOPE>`;
    expect(tallyVouchers(xml).rows).toEqual([
      ["2026-04-01", "Sales", "12", "Sharma & Sons", 11800, "Being goods sold"],
      ["2026-04-02", "Payment", "3", "Rent", 25000, null],
    ]);
    expect(tallyVouchers(xml, "Sales").rows).toHaveLength(1);
    expect(tallyLedgers(xml).rows).toEqual([["Cash", "Cash-in-Hand", 1000, -2500.5]]);
  });
});
