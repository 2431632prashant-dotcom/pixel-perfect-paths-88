import { jsPDF } from "jspdf";
import type { Trip } from "./trips";
import type { DayPlan } from "./planner";
import { estimateBudget, tripDays, type Accommodation, type Transport } from "./planner";

export function itineraryPdf(trip: Trip, plan: DayPlan[], notes: string): Blob {
  const pdf = new jsPDF();
  let y = 20;
  const line = (text: string, size = 11) => {
    pdf.setFontSize(size);
    const lines = pdf.splitTextToSize(text.replace(/₹/g, "INR ").replace(/→/g, "to").replace(/[^\x20-\x7E\n]/g, ""), 175) as string[];
    for (const l of lines) {
      if (y > 275) { pdf.addPage(); y = 20; }
      pdf.text(l, 18, y); y += size * 0.48 + 2;
    }
  };
  line("YATRA | " + trip.destination + " itinerary", 20);
  line(`${trip.starting_location} to ${trip.destination}`);
  line(`${trip.departure_date} to ${trip.return_date} | ${trip.travellers} traveller(s)`);
  const b = estimateBudget({ budget: Number(trip.budget), travellers: trip.travellers, days: tripDays(trip.departure_date, trip.return_date), accommodation: trip.accommodation as Accommodation, transport: trip.transport as Transport, itinerary: plan });
  line(`Budget: INR ${Number(trip.budget).toLocaleString("en-IN")} | Estimated total: INR ${b.total.toLocaleString("en-IN")}`);
  line("Fees, durations and costs are estimates. Confirm locally.");
  for (const day of plan) {
    y += 7;
    line(`Day ${day.day} | ${day.date}`, 14);
    for (const activity of day.activities) line(`${activity.start} - ${activity.title} (${activity.hours}h, INR ${activity.cost.toLocaleString("en-IN")} est.)`);
    if (day.tip) line("Tip: " + day.tip);
  }
  if (notes.trim()) { y += 7; line("Travel notes", 14); line(notes); }
  const pages = pdf.getNumberOfPages();
  for (let i = 1; i <= pages; i++) { pdf.setPage(i); pdf.setFontSize(9); pdf.text(`Yatra | ${i} / ${pages}`, 18, 289); }
  return pdf.output("blob");
}

export function downloadItinerary(trip: Trip, plan: DayPlan[], notes: string) {
  const blob = itineraryPdf(trip, plan, notes);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `Yatra-${trip.destination}-${trip.departure_date}.pdf`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}