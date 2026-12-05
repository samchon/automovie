interface IGuardRenderModeRetirementAttemptPrimary {
  error: unknown;
}

export interface IGuardRenderModeRetirementAttempt {
  run: () => void;
  primary?: IGuardRenderModeRetirementAttemptPrimary;
}
