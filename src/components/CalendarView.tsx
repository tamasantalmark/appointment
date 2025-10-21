import { format, startOfWeek, addDays, isSameDay, parseISO } from "date-fns";
import { hu } from "date-fns/locale";
import { Card } from "@/components/ui/card";

interface CalendarViewProps {
  appointments: any[];
  currentDate: Date;
  viewMode: "week" | "day";
  onAppointmentClick: (appointment: any) => void;
}

const CalendarView = ({ 
  appointments, 
  currentDate, 
  viewMode,
  onAppointmentClick 
}: CalendarViewProps) => {
  const weekStart = startOfWeek(currentDate, { weekStartsOn: 1 });
  const daysToShow = viewMode === "week" ? 7 : 1;
  const days = Array.from({ length: daysToShow }, (_, i) => 
    viewMode === "week" ? addDays(weekStart, i) : currentDate
  );

  // Grid config: 7:00 - 20:00
  const START_HOUR = 7;
  const HOURS_COUNT = 12;
  const ROW_HEIGHT = 120; // px per hour row
  const hours = Array.from({ length: HOURS_COUNT }, (_, i) => START_HOUR + i);

  const getAppointmentsForDay = (day: Date) => {
    return appointments.filter(apt => {
      const aptDate = parseISO(apt.appointment_date);
      return isSameDay(aptDate, day);
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "confirmed": return "bg-primary text-primary-foreground";
      case "scheduled": return "bg-secondary text-secondary-foreground";
      case "cancelled": return "bg-destructive text-destructive-foreground";
      case "completed": return "bg-muted text-muted-foreground";
      default: return "bg-secondary text-secondary-foreground";
    }
  };

  return (
    <div className="border rounded-lg overflow-hidden">
      {/* Scroll container holds header + grid to keep columns aligned when scrollbar appears */}
      <div className="overflow-y-auto max-h-[600px]">
        {/* Header with days (sticky inside the same scroller to avoid misalignment) */}
        <div
          className="grid sticky top-0 z-10"
          style={{ gridTemplateColumns: `80px repeat(${daysToShow}, 1fr)` }}
        >
          <div className="bg-muted p-3 border-b border-r font-medium text-sm">Idő</div>
          {days.map((day, i) => (
            <div key={i} className="bg-muted p-3 border-b text-center">
              <div className="font-semibold">{format(day, "EEE", { locale: hu })}</div>
              <div className="text-sm text-muted-foreground">{format(day, "MMM d")}</div>
            </div>
          ))}
        </div>

        {/* Time grid (single grid to keep perfect alignment) */}
        <div
          className="grid relative"
          style={{
            gridTemplateColumns: `80px repeat(${daysToShow}, 1fr)`,
            gridTemplateRows: `repeat(${HOURS_COUNT}, ${ROW_HEIGHT}px)`
          }}
        >
          {/* Hour labels in the first column */}
          {hours.map((hour, row) => (
            <div
              key={hour}
              style={{ gridColumn: 1, gridRow: row + 1 }}
              className="border-b last:border-b-0 border-r p-2 text-sm text-muted-foreground font-medium"
            >
              {hour}:00
            </div>
          ))}

          {/* Day cells to draw the grid lines */}
          {hours.map((_, row) => (
            days.map((_, dayIdx) => (
              <div
                key={`cell-${row}-${dayIdx}`}
                style={{ gridColumn: dayIdx + 2, gridRow: row + 1 }}
                className="border-b last:border-b-0 border-r"
              />
            ))
          ))}

          {/* Event layers per day column spanning all rows */}
          {days.map((day, dayIdx) => {
            const dayAppointments = getAppointmentsForDay(day);
            const totalHeightPx = HOURS_COUNT * ROW_HEIGHT;
            return (
              <div
                key={`daycol-${dayIdx}`}
                style={{ gridColumn: dayIdx + 2, gridRow: `1 / span ${HOURS_COUNT}`, position: 'relative' }}
              >
                {dayAppointments.map((apt) => {
                  const [hStr, mStr] = (apt.start_time || '00:00').split(':');
                  const startHour = parseInt(hStr || '0', 10) || 0;
                  const startMin = parseInt(mStr || '0', 10) || 0;
                  const startOffsetMin = (startHour - START_HOUR) * 60 + startMin;
                  const durationMin = Number(apt?.services?.duration) || 30;
                  const topPx = Math.max(0, (startOffsetMin * ROW_HEIGHT) / 60);
                  const remainingPx = totalHeightPx - topPx;
                  const heightPx = Math.max(16, Math.min(remainingPx, (durationMin * ROW_HEIGHT) / 60));
                  return (
                    <Card
                      key={apt.id}
                      className={`p-2 cursor-pointer hover:shadow-md transition-shadow ${getStatusColor(apt.status)}`}
                      onClick={() => onAppointmentClick(apt)}
                      style={{ position: 'absolute', left: 4, right: 4, top: `${topPx}px`, height: `${heightPx}px`, overflow: 'hidden' }}
                    >
                      <div className="text-xs font-semibold truncate">{apt.customer_name}</div>
                      <div className="text-xs truncate">{apt.services?.name}</div>
                      <div className="text-xs opacity-80">{apt.start_time?.slice(0, 5)}</div>
                    </Card>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default CalendarView;
