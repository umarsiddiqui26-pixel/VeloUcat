import { TableData, UCATQuestion } from "../types/ucat";

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function buildNumberOptions(
  exact: number,
  distractors: number[],
  formatter: (n: number) => string
): { options: string[]; correctIndex: number } {
  const uniqueVals = [exact];
  for (const d of distractors) {
    if (
      Number.isFinite(d) &&
      d > 0 &&
      !uniqueVals.some((v) => Math.abs(v - d) < 0.005)
    ) {
      uniqueVals.push(d);
    }
  }
  while (uniqueVals.length < 4) {
    const candidate = Math.max(1, exact * (0.82 + uniqueVals.length * 0.11));
    if (!uniqueVals.some((v) => Math.abs(v - candidate) < 0.05)) {
      uniqueVals.push(candidate);
    }
  }
  const sliced = uniqueVals.slice(0, 4);
  const formattedPairs = sliced.map((v, idx) => ({
    label: formatter(v),
    isCorrect: idx === 0,
  }));
  // Sort numerically/lexicographically or shuffle cleanly
  for (let i = formattedPairs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [formattedPairs[i], formattedPairs[j]] = [formattedPairs[j], formattedPairs[i]];
  }
  return {
    options: formattedPairs.map((p) => p.label),
    correctIndex: formattedPairs.findIndex((p) => p.isCorrect),
  };
}

export function generateQRQuestionSet(count = 12): UCATQuestion[] {
  const questions: UCATQuestion[] = [];
  const stamp = Date.now();

  // Scenario 1: Hospital Outpatient Clinic Triage & Overruns
  {
    const monA = randInt(32, 48);
    const tueA = randInt(36, 54);
    const wedA = randInt(28, 44);
    const monWait = randInt(18, 28);
    const tueWait = randInt(22, 34);
    const wedWait = randInt(14, 24);
    const table: TableData = {
      title: "City General Hospital — Outpatient Clinic Log (Mon–Wed)",
      headers: ["Day", "Patients Seen", "Mean Wait (min)", "No-Show %"],
      rows: [
        ["Monday", monA, monWait, "12%"],
        ["Tuesday", tueA, tueWait, "15%"],
        ["Wednesday", wedA, wedWait, "10%"],
      ],
      footnote: "All appointments scheduled in 20-minute slots.",
    };

    const totalPatients = monA + tueA + wedA;
    const totalWaitMins = monA * monWait + tueA * tueWait + wedA * wedWait;
    const weightedMean = totalWaitMins / totalPatients;
    const unweightedMean = (monWait + tueWait + wedWait) / 3;

    const q1 = buildNumberOptions(
      weightedMean,
      [unweightedMean, weightedMean * 1.12, weightedMean * 0.88],
      (v) => `${v.toFixed(1)} min`
    );
    questions.push({
      id: `qr-${stamp}-1`,
      subtest: "QR",
      kind: "qr-table",
      passageTitle: "Hospital Outpatient Weighted Mean",
      stimulus:
        "Use the hospital clinic log below to calculate the true waiting time across all three days.",
      table,
      prompt:
        "What is the overall weighted mean wait time per patient across Monday to Wednesday (to 1 decimal place)?",
      ...q1,
      explanation: `Multiply each day's patients by its mean wait: (${monA}×${monWait}) + (${tueA}×${tueWait}) + (${wedA}×${wedWait}) = ${totalWaitMins} total minutes. Divide by ${totalPatients} total patients = ${weightedMean.toFixed(1)} min.`,
      trapNote: `Classic UCAT trap: averaging the three wait times directly (${unweightedMean.toFixed(1)} min) ignores different patient counts per day!`,
      targetSeconds: 43,
    });

    const pctIncrease = ((tueWait - wedWait) / wedWait) * 100;
    const wrongDenom = ((tueWait - wedWait) / tueWait) * 100;
    const q2 = buildNumberOptions(
      pctIncrease,
      [wrongDenom, tueWait - wedWait, pctIncrease * 1.25],
      (v) => `${v.toFixed(1)}%`
    );
    questions.push({
      id: `qr-${stamp}-2`,
      subtest: "QR",
      kind: "qr-table",
      passageTitle: "Wait-Time Percentage Change",
      stimulus: "Refer to the outpatient clinic log below.",
      table,
      prompt:
        "By what percentage was Tuesday's mean wait time higher than Wednesday's mean wait time?",
      ...q2,
      explanation: `Percentage higher than Wednesday = (${tueWait} - ${wedWait}) / ${wedWait} × 100 = ${pctIncrease.toFixed(1)}%.`,
      trapNote: `Denominator swap trap: dividing by Tuesday (${tueWait}) gives ${wrongDenom.toFixed(1)}%, which is wrong because the baseline is 'than Wednesday'.`,
      targetSeconds: 38,
    });
  }

  // Scenario 2: FX Currency & Wire Commission (UK / Pakistan / US)
  {
    const gbpRate = 352 + randInt(0, 14);
    const usdRate = 278 + randInt(0, 10);
    const feeGbp = randInt(12, 22);
    const commissionPct = randInt(2, 4);
    const transferGbp = randInt(4, 9) * 100;

    const table: TableData = {
      title: "International Exam & Tuition Remittance Tariffs",
      headers: ["Currency", "Exchange Rate (PKR)", "Flat Wire Fee", "FX Commission"],
      rows: [
        ["GBP (£)", `1 GBP = ${gbpRate} PKR`, `£${feeGbp}`, `${commissionPct}%`],
        ["USD ($)", `1 USD = ${usdRate} PKR`, "$18", "2.5%"],
      ],
      footnote: "Flat wire fee is deducted BEFORE FX commission is applied to the remaining amount.",
    };

    const afterFee = transferGbp - feeGbp;
    const netGbpConverted = afterFee * (1 - commissionPct / 100);
    const receivedPkr = netGbpConverted * gbpRate;
    const trapOrderPkr = (transferGbp * (1 - commissionPct / 100) - feeGbp) * gbpRate;
    const noFeePkr = transferGbp * gbpRate;

    const q3 = buildNumberOptions(
      receivedPkr,
      [trapOrderPkr, noFeePkr, receivedPkr * 0.94],
      (v) => `PKR ${Math.round(v).toLocaleString()}`
    );
    questions.push({
      id: `qr-${stamp}-3`,
      subtest: "QR",
      kind: "qr-table",
      passageTitle: "FX Remittance Fee Order",
      stimulus: `A student sends £${transferGbp} via GBP transfer using the tariff table below.`,
      table,
      prompt: "How many PKR will the recipient receive (to the nearest PKR)?",
      ...q3,
      explanation: `Step 1: Deduct flat fee: £${transferGbp} - £${feeGbp} = £${afterFee}. Step 2: Deduct ${commissionPct}% commission: £${afterFee} × ${(1 - commissionPct / 100).toFixed(2)} = £${netGbpConverted.toFixed(2)}. Step 3: Multiply by ${gbpRate} = PKR ${Math.round(receivedPkr).toLocaleString()}.`,
      trapNote: "Read footnotes! Applying commission before deducting the flat fee changes the answer.",
      targetSeconds: 43,
    });
  }

  // Scenario 3: Ambulance Fleet Fuel & Speed Logistics
  {
    const distA = randInt(9, 16) * 10;
    const speedA = randInt(60, 80);
    const fuelRateLPer100 = randInt(11, 16);
    const dieselPrice = 1.48;
    const table: TableData = {
      title: "Regional Ambulance Transfer Schedule",
      headers: ["Route", "Distance (km)", "Avg Speed (km/h)", "Fuel Burn (L/100 km)"],
      rows: [
        ["North Wing", distA, speedA, fuelRateLPer100],
        ["South Wing", distA + 40, speedA - 10, fuelRateLPer100 + 2],
      ],
      footnote: `Diesel cost: £${dieselPrice.toFixed(2)} per litre. Mandatory 15-minute handover pause per trip.`,
    };

    const driveMins = (distA / speedA) * 60;
    const totalTripMins = driveMins + 15;
    const q4 = buildNumberOptions(
      totalTripMins,
      [driveMins, totalTripMins + 15, (distA / (speedA - 10)) * 60 + 15],
      (v) => `${Math.round(v)} min`
    );
    questions.push({
      id: `qr-${stamp}-4`,
      subtest: "QR",
      kind: "qr-table",
      passageTitle: "Ambulance Turnaround Time",
      stimulus: "Check the transfer schedule and footnote carefully.",
      table,
      prompt:
        "How many total minutes does one North Wing transfer take, including the handover pause (nearest minute)?",
      ...q4,
      explanation: `Driving time = (${distA} / ${speedA}) × 60 = ${driveMins.toFixed(1)} min. Add the mandatory 15-minute handover pause = ${Math.round(totalTripMins)} min.`,
      trapNote: "Always check footnotes for fixed breaks, setup times, or surcharges.",
      targetSeconds: 40,
    });

    const roundTripFuelCost = ((distA * 2) / 100) * fuelRateLPer100 * dieselPrice;
    const oneWayFuelCost = roundTripFuelCost / 2;
    const q5 = buildNumberOptions(
      roundTripFuelCost,
      [oneWayFuelCost, roundTripFuelCost * 1.15, roundTripFuelCost * 0.8],
      (v) => `£${v.toFixed(2)}`
    );
    questions.push({
      id: `qr-${stamp}-5`,
      subtest: "QR",
      kind: "qr-table",
      passageTitle: "Round-Trip Fuel Expenditure",
      stimulus: "An ambulance completes a North Wing round trip (out and back).",
      table,
      prompt: "What is the total diesel cost for the round trip?",
      ...q5,
      explanation: `Round trip distance = ${distA} × 2 = ${distA * 2} km. Litres burned = (${distA * 2}/100) × ${fuelRateLPer100} = ${(((distA * 2) / 100) * fuelRateLPer100).toFixed(2)} L. Cost × £${dieselPrice.toFixed(2)} = £${roundTripFuelCost.toFixed(2)}.`,
      trapNote: "Spot 'round trip' vs 'one-way'—half the cost (£" + oneWayFuelCost.toFixed(2) + ") is always planted as a trap option!",
      targetSeconds: 42,
    });
  }

  // Scenario 4: Progressive Income Tax Slices
  {
    const salary = randInt(52, 78) * 1000;
    const allowance = 12500;
    const basicCap = 50000;
    const table: TableData = {
      title: "Annual Clinical Resident Income Tax Bands",
      headers: ["Taxable Band", "Annual Income Range", "Tax Rate"],
      rows: [
        ["Personal Allowance", "£0 – £12,500", "0%"],
        ["Basic Rate", "£12,501 – £50,000", "20%"],
        ["Higher Rate", "Above £50,000", "40%"],
      ],
      footnote: "Each tax rate applies ONLY to income falling inside that band.",
    };

    const basicTax = (basicCap - allowance) * 0.2;
    const higherTax = (salary - basicCap) * 0.4;
    const totalTax = basicTax + higherTax;
    const flatTrap = salary * 0.4;
    const netPay = salary - totalTax;

    const q6 = buildNumberOptions(
      totalTax,
      [flatTrap, (salary - allowance) * 0.4, totalTax - 2500],
      (v) => `£${Math.round(v).toLocaleString()}`
    );
    questions.push({
      id: `qr-${stamp}-6`,
      subtest: "QR",
      kind: "qr-table",
      passageTitle: "Progressive Tax Bracket Slice",
      stimulus: `A specialty registrar earns £${salary.toLocaleString()} gross per year.`,
      table,
      prompt: "How much total annual income tax does the registrar pay?",
      ...q6,
      explanation: `£0–£12,500 = £0. Basic band (£50,000 − £12,500 = £37,500) × 20% = £${basicTax.toLocaleString()}. Higher band (£${salary.toLocaleString()} − £50,000 = £${(salary - basicCap).toLocaleString()}) × 40% = £${higherTax.toLocaleString()}. Total tax = £${totalTax.toLocaleString()}.`,
      trapNote: `Never multiply the entire £${salary.toLocaleString()} salary by 40% (£${flatTrap.toLocaleString()}). Tax bands are marginal slices!`,
      targetSeconds: 45,
    });

    const q7 = buildNumberOptions(
      netPay,
      [salary - flatTrap, netPay + 2500, salary - (salary - allowance) * 0.2],
      (v) => `£${Math.round(v).toLocaleString()}`
    );
    questions.push({
      id: `qr-${stamp}-7`,
      subtest: "QR",
      kind: "qr-table",
      passageTitle: "Net Take-Home Pay",
      stimulus: `Same registrar earning £${salary.toLocaleString()} gross per year.`,
      table,
      prompt: "What is the registrar's annual net take-home pay after income tax?",
      ...q7,
      explanation: `Net pay = Gross salary (£${salary.toLocaleString()}) − Total tax (£${totalTax.toLocaleString()}) = £${netPay.toLocaleString()}.`,
      trapNote: "In multi-question sets, jot intermediate tax totals on your Alt+V scratchpad so Q2 takes 10 seconds.",
      targetSeconds: 32,
    });
  }

  // Scenario 5: Clinical Trial Dosage & Concentration
  {
    const weightKg = randInt(60, 88);
    const dosePerKg = 15;
    const vialConcMgPerMl = 25;
    const table: TableData = {
      title: "IV Infusion Protocol — Ward B",
      headers: ["Drug", "Target Dose", "Vial Concentration", "Vial Volume"],
      rows: [
        ["Antibiotic X", `${dosePerKg} mg/kg`, `${vialConcMgPerMl} mg/mL`, "20 mL"],
        ["Analgesic Y", "2 mg/kg", "10 mg/mL", "10 mL"],
      ],
      footnote: "Vials cannot be shared between patients; partial vials must be discarded.",
    };

    const totalMg = weightKg * dosePerKg;
    const requiredMl = totalMg / vialConcMgPerMl;
    const vialsNeeded = Math.ceil(requiredMl / 20);
    const q8 = buildNumberOptions(
      requiredMl,
      [totalMg / 20, requiredMl * 1.5, weightKg * 0.8],
      (v) => `${v.toFixed(1)} mL`
    );
    questions.push({
      id: `qr-${stamp}-8`,
      subtest: "QR",
      kind: "qr-table",
      passageTitle: "IV Dosage Volume Calculation",
      stimulus: `A patient weighing ${weightKg} kg requires a single loading dose of Antibiotic X.`,
      table,
      prompt: "What volume of Antibiotic X solution (in mL) must be drawn up for this patient?",
      ...q8,
      explanation: `Total mg = ${weightKg} kg × ${dosePerKg} mg/kg = ${totalMg} mg. Volume = ${totalMg} mg ÷ ${vialConcMgPerMl} mg/mL = ${requiredMl.toFixed(1)} mL.`,
      trapNote: `Watch units: dose is mg/kg, concentration is mg/mL. And ${vialsNeeded} full vial(s) would be opened.`,
      targetSeconds: 38,
    });
  }

  // Scenario 6: Medical School Admissions Conversion Funnel
  {
    const apps = randInt(18, 28) * 100;
    const interviewPct = randInt(22, 32);
    const offerRateFromInterview = randInt(35, 50);
    const table: TableData = {
      title: "2026 Medical Admissions Funnel",
      headers: ["Stage", "Rate / Count", "Notes"],
      rows: [
        ["Total Applicants", apps.toLocaleString(), "All eligible UCAT scorers"],
        ["Invited to MMI", `${interviewPct}% of applicants`, "Top cognitive cutoff"],
        ["Offers Made", `${offerRateFromInterview}% of MMI interviewees`, "Conditional + Unconditional"],
      ],
    };

    const mmiCount = (apps * interviewPct) / 100;
    const offers = (mmiCount * offerRateFromInterview) / 100;
    const overallPct = (offers / apps) * 100;
    const q9 = buildNumberOptions(
      offers,
      [(apps * offerRateFromInterview) / 100, mmiCount, offers * 1.2],
      (v) => `${Math.round(v)} offers`
    );
    questions.push({
      id: `qr-${stamp}-9`,
      subtest: "QR",
      kind: "qr-table",
      passageTitle: "Sequential Admissions Funnel",
      stimulus: "Analyze the 2026 medical admissions funnel below.",
      table,
      prompt: `Approximately how many total offers were made from the ${apps.toLocaleString()} applicants (overall offer rate ≈ ${overallPct.toFixed(1)}%)?`,
      ...q9,
      explanation: `MMI count = ${apps} × ${interviewPct}% = ${mmiCount}. Offers = ${mmiCount} × ${offerRateFromInterview}% = ${Math.round(offers)} offers.`,
      trapNote: "Never apply the 2nd percentage directly to total applicants—chain the percentages sequentially!",
      targetSeconds: 38,
    });
  }

  // Scenario 7: Retail Pharmacy Margin & VAT
  {
    const cost = randInt(24, 48);
    const markupPct = randInt(25, 45);
    const vatPct = 20;
    const table: TableData = {
      title: "Medical Supply Pricing Breakdown",
      headers: ["Item", "Wholesale Cost", "Retail Markup (Pre-VAT)", "VAT Rate"],
      rows: [
        ["Digital Otoscope", `£${cost}.00`, `${markupPct}%`, `${vatPct}%`],
        ["Pulse Oximeter", "£18.00", "30%", "20%"],
      ],
    };
    const preVat = cost * (1 + markupPct / 100);
    const finalPrice = preVat * (1 + vatPct / 100);
    const additiveTrap = cost * (1 + (markupPct + vatPct) / 100);
    const q10 = buildNumberOptions(
      finalPrice,
      [additiveTrap, preVat, finalPrice * 1.12],
      (v) => `£${v.toFixed(2)}`
    );
    questions.push({
      id: `qr-${stamp}-10`,
      subtest: "QR",
      kind: "qr-table",
      passageTitle: "Successive Percentage Markup & VAT",
      stimulus: "Calculate the final customer checkout price for one Digital Otoscope.",
      table,
      prompt: "What is the VAT-inclusive retail price of one Digital Otoscope?",
      ...q10,
      explanation: `Pre-VAT retail = £${cost} × ${(1 + markupPct / 100).toFixed(2)} = £${preVat.toFixed(2)}. Add ${vatPct}% VAT: £${preVat.toFixed(2)} × 1.20 = £${finalPrice.toFixed(2)}.`,
      trapNote: `Successive percentages compound multiplicatively! Simply adding ${markupPct}% + ${vatPct}% = ${markupPct + vatPct}% gives £${additiveTrap.toFixed(2)}, which is wrong.`,
      targetSeconds: 40,
    });
  }

  // Scenario 8: Solar Microgrid Battery & Clinic Load
  {
    const panels = randInt(16, 26);
    const wattPerPanel = 400;
    const peakSunHours = 5.5;
    const effPct = 80;
    const table: TableData = {
      title: "Rural Clinic Solar Microgrid Specs",
      headers: ["Parameter", "Specification"],
      rows: [
        ["Installed Panels", `${panels} panels × ${wattPerPanel} W`],
        ["Peak Sun Hours / Day", `${peakSunHours} hours`],
        ["System Efficiency", `${effPct}% (after inverter losses)`],
      ],
    };
    const kwhDay = ((panels * wattPerPanel) / 1000) * peakSunHours * (effPct / 100);
    const noLoss = ((panels * wattPerPanel) / 1000) * peakSunHours;
    const q11 = buildNumberOptions(
      kwhDay,
      [noLoss, kwhDay * 10, kwhDay * 0.72],
      (v) => `${v.toFixed(1)} kWh`
    );
    questions.push({
      id: `qr-${stamp}-11`,
      subtest: "QR",
      kind: "qr-table",
      passageTitle: "Clinic Microgrid Energy Yield",
      stimulus: "Determine daily usable electrical output for the rural clinic.",
      table,
      prompt: "How many usable kilowatt-hours (kWh) does the array generate per day (to 1 decimal place)?",
      ...q11,
      explanation: `Rated array = (${panels} × ${wattPerPanel}) / 1000 = ${((panels * wattPerPanel) / 1000).toFixed(1)} kW. Multiply by ${peakSunHours} h × 0.${effPct} efficiency = ${kwhDay.toFixed(1)} kWh.`,
      trapNote: "Watch W vs kW (divide by 1,000) and don't skip the 80% efficiency multiplier.",
      targetSeconds: 43,
    });
  }

  // Fill remaining requested count if needed
  while (questions.length < count) {
    const base = questions[questions.length % 11];
    questions.push({ ...base, id: `${base.id}-dup-${questions.length}` });
  }
  return questions.slice(0, count);
}
