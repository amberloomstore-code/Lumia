import { format, formatDistanceToNow } from 'date-fns';
import type { Profile } from '@shared/schema';
import { User, Clock } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

interface AuditInfoProps {
  updatedAt?: Date | string | null;
  lastEditedBy?: Profile | null;
  variant?: 'compact' | 'full';
  className?: string;
}

export function AuditInfo({
  updatedAt,
  lastEditedBy,
  variant = 'compact',
  className,
}: AuditInfoProps) {
  if (!updatedAt && !lastEditedBy) return null;

  const date = updatedAt ? new Date(updatedAt) : null;
  const formattedDate = date ? format(date, 'MMM d, yyyy h:mm a') : '';
  const relativeTime = date ? formatDistanceToNow(date, { addSuffix: true }) : '';
  const editorName = lastEditedBy?.fullName || lastEditedBy?.email || 'Unknown';

  if (variant === 'compact') {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <div
            className={cn(
              'flex items-center gap-1.5 text-xs text-muted-foreground cursor-default',
              className
            )}
          >
            {lastEditedBy && (
              <>
                <User className="h-3 w-3" />
                <span className="truncate max-w-[100px]">{editorName}</span>
              </>
            )}
            {date && (
              <>
                {lastEditedBy && <span className="text-muted-foreground/50">|</span>}
                <Clock className="h-3 w-3" />
                <span>{relativeTime}</span>
              </>
            )}
          </div>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="text-xs">
          <p>
            {lastEditedBy ? `Last edited by ${editorName}` : 'Last updated'}
            {date && ` on ${formattedDate}`}
          </p>
        </TooltipContent>
      </Tooltip>
    );
  }

  // Full variant
  return (
    <div className={cn('flex flex-col gap-1 text-sm text-muted-foreground', className)}>
      {lastEditedBy && (
        <div className="flex items-center gap-2">
          <User className="h-4 w-4" />
          <span>Last edited by {editorName}</span>
        </div>
      )}
      {date && (
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4" />
          <span>{formattedDate}</span>
          <span className="text-muted-foreground/60">({relativeTime})</span>
        </div>
      )}
    </div>
  );
}
