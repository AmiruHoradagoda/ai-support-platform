import { Alert, Box, Divider, Paper, Stack, Typography } from "@mui/material";

import type { AiSuggestion } from "../types";

import {
  triageOutputSchema,
  type TriageOutput,
} from "../schemas/ai-output.schema";

import { AiReviewStatusBadge } from "./ai-review-status-badge";
import { TriageReviewActions } from "./triage-review-actions";

type Props = {
  suggestion: AiSuggestion;
  userId: string;
  ticketId: string;
  canReview: boolean;
};

export function TriageSuggestionCard({
  suggestion,
  userId,
  ticketId,
  canReview,
}: Props) {
  const original = triageOutputSchema.safeParse(suggestion.structuredResult);

  const reviewed = triageOutputSchema.safeParse(suggestion.reviewedResult);

  const isApproved =
    suggestion.reviewStatus === "ACCEPTED" ||
    suggestion.reviewStatus === "EDITED";

  return (
    <Paper variant="outlined">
      <Stack
        direction="row"
        spacing={1}
        sx={{
          px: 2,
          py: 1.5,
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          AI triage
        </Typography>

        <AiReviewStatusBadge status={suggestion.reviewStatus} />
      </Stack>

      <Divider />

      <Stack spacing={2} sx={{ p: 2 }}>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ fontWeight: 600 }}
        >
          Original AI result
        </Typography>

        {original.success ? (
          <TriageResult result={original.data} />
        ) : (
          <Alert severity="error">Invalid AI triage result.</Alert>
        )}

        {isApproved && (
          <>
            <Divider />

            <Typography
              variant="caption"
              color="success.main"
              sx={{ fontWeight: 600 }}
            >
              Reviewed result
            </Typography>

            {reviewed.success ? (
              <TriageResult result={reviewed.data} />
            ) : (
              <Alert severity="error">Invalid reviewed result.</Alert>
            )}
          </>
        )}

        {canReview &&
          suggestion.reviewStatus === "PENDING" &&
          original.success && (
            <>
              <Divider />

              <TriageReviewActions
                userId={userId}
                ticketId={ticketId}
                suggestionId={suggestion.id}
                result={original.data}
              />
            </>
          )}
      </Stack>
    </Paper>
  );
}

function TriageResult({ result }: { result: TriageOutput }) {
  return (
    <Stack spacing={1.5}>
      <Typography
        variant="body2"
        sx={{
          whiteSpace: "pre-wrap",
          overflowWrap: "anywhere",
          lineHeight: 1.65,
        }}
      >
        {result.summary}
      </Typography>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
          gap: 2,
          bgcolor: "background.default",
          borderRadius: 1,
          p: 1.5,
        }}
      >
        <Box>
          <Typography variant="caption" color="text.secondary">
            Category
          </Typography>

          <Typography
            variant="body2"
            sx={{ fontWeight: 500, overflowWrap: "anywhere" }}
          >
            {result.category
              .replace(/_/g, " ")
              .toLowerCase()
              .replace(/\b\w/g, (character) => character.toUpperCase())}
          </Typography>
        </Box>

        <Box>
          <Typography variant="caption" color="text.secondary">
            Priority
          </Typography>

          <Typography variant="body2" sx={{ fontWeight: 500 }}>
            {result.priority
              .toLowerCase()
              .replace(/\b\w/g, (character) => character.toUpperCase())}
          </Typography>
        </Box>
      </Box>
    </Stack>
  );
}
