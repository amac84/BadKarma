import type { ReactNode } from 'react';
import {
  Button,
  Card,
  ProgressBar,
  Skeleton,
  SkeletonItem,
  Spinner,
  Text,
} from '@fluentui/react-components';
import { ArrowClockwise24Regular } from '@fluentui/react-icons';

export function PageSkeleton({ label = 'Loading content' }: { label?: string }) {
  return (
    <div className="async-skeleton" role="status" aria-label={label}>
      <Skeleton>
        <SkeletonItem size={32} />
        <SkeletonItem size={16} />
        <SkeletonItem size={96} />
        <SkeletonItem size={96} />
      </Skeleton>
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function InlineError({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <Card className="async-message" role="alert">
      <Text weight="semibold">Unable to load this content</Text>
      <Text>{message}</Text>
      {onRetry && (
        <Button icon={<ArrowClockwise24Regular />} onClick={onRetry}>
          Try again
        </Button>
      )}
    </Card>
  );
}

export function EmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <Card className="empty-state">
      {icon}
      <Text size={500} weight="semibold">{title}</Text>
      <Text>{description}</Text>
      {action}
    </Card>
  );
}

export function RefreshIndicator({ active, label = 'Refreshing' }: { active: boolean; label?: string }) {
  if (!active) return null;
  return (
    <div className="refresh-indicator" role="status" aria-live="polite">
      <Spinner size="tiny" />
      <Text size={200}>{label}</Text>
    </div>
  );
}

export function ActionProgress({ active }: { active: boolean }) {
  return active ? <ProgressBar aria-label="Saving" /> : null;
}
