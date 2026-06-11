"use client";

import { DEFAULT_UNIT_PRICES, TAX_RATE } from "@/constants";
import type { Survey, EstimateLineItem, WorkType, RoomType } from "@/types";
import { addDays } from "@/lib/utils";
import { ESTIMATE_VALIDITY_DAYS } from "@/constants";

export function generateEstimateLineItems(survey: Survey): EstimateLineItem[] {
  return survey.items.map((item, index) => {
    const unitPriceEntry = DEFAULT_UNIT_PRICES.find((p) => p.workType === item.workType);
    const unitPrice = unitPriceEntry?.unitPrice ?? 0;
    const unit = unitPriceEntry?.unit ?? "式";
    const quantity = item.area ?? item.quantity ?? 1;
    const amount = unitPrice * quantity;

    return {
      id: `line-${index}`,
      surveyItemId: item.id,
      description: item.description || `${item.roomType} - ${item.workType}`,
      workType: item.workType as WorkType,
      roomType: item.roomType as RoomType,
      unit,
      quantity,
      unitPrice,
      amount,
      notes: item.notes,
    };
  });
}

export function calculateEstimateTotals(lineItems: EstimateLineItem[]) {
  const subtotal = lineItems.reduce((sum, item) => sum + item.amount, 0);
  const taxAmount = Math.floor(subtotal * TAX_RATE);
  const total = subtotal + taxAmount;
  return { subtotal, taxAmount, total, taxRate: TAX_RATE };
}

export function getEstimateDates() {
  const issueDate = new Date();
  const expiryDate = addDays(issueDate, ESTIMATE_VALIDITY_DAYS);
  return { issueDate, expiryDate };
}
