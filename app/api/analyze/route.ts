import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

import { InputValidationError } from "@/lib/analysis/input";
import { executeAnalysis } from "@/lib/analysis/run-analysis";

export async function POST(request: NextRequest) {
  try {
    const payload = await request.json();
    const analysis = await executeAnalysis(payload);

    return NextResponse.json({
      analysisId: analysis.analysisId,
      result: analysis.result,
      ownSiteSummary: analysis.ownSiteSummary,
      competitorSummaries: analysis.competitorSummaries
    });
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: "Invalid input",
          issues: error.flatten()
        },
        { status: 400 }
      );
    }

    if (error instanceof InputValidationError) {
      return NextResponse.json(
        {
          error: error.message
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}
