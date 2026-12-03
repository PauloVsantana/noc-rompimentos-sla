"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { CalendarIcon } from "lucide-react";
import { format, startOfMonth, endOfMonth, subDays } from "date-fns";
import { ptBR } from "date-fns/locale";

interface DateFilterProps {
  value?: { start: Date; end: Date };
  onChange?: (range: { start: Date; end: Date }) => void;
  onDateChange?: (startDate: Date, endDate: Date) => void;
}

export function DateFilter({ value, onChange, onDateChange }: DateFilterProps) {
  const [dateRange, setDateRange] = useState<{
    from: Date;
    to: Date;
  }>(() => {
    // Usar valor externo ou iniciar com o mes atual
    if (value) {
      return { from: value.start, to: value.end };
    }
    const now = new Date();
    return {
      from: startOfMonth(now),
      to: endOfMonth(now),
    };
  });

  useEffect(() => {
    if (value && (value.start !== dateRange.from || value.end !== dateRange.to)) {
      setDateRange({ from: value.start, to: value.end });
    }
  }, [value]);

  useEffect(() => {
    if (onChange) {
      onChange({ start: dateRange.from, end: dateRange.to });
    }
    if (onDateChange) {
      onDateChange(dateRange.from, dateRange.to);
    }
  }, [dateRange]);

  const presets = [
    {
      label: "Hoje",
      getValue: () => {
        const now = new Date();
        now.setHours(0, 0, 0, 0);
        const end = new Date();
        end.setHours(23, 59, 59, 999);
        return { from: now, to: end };
      },
    },
    {
      label: "Ultimos 7 dias",
      getValue: () => {
        const end = new Date();
        end.setHours(23, 59, 59, 999);
        const start = subDays(end, 7);
        start.setHours(0, 0, 0, 0);
        return { from: start, to: end };
      },
    },
    {
      label: "Mes Atual",
      getValue: () => {
        const now = new Date();
        return { from: startOfMonth(now), to: endOfMonth(now) };
      },
    },
    {
      label: "Ultimos 30 dias",
      getValue: () => {
        const end = new Date();
        end.setHours(23, 59, 59, 999);
        const start = subDays(end, 30);
        start.setHours(0, 0, 0, 0);
        return { from: start, to: end };
      },
    },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex flex-wrap gap-1">
        {presets.map((preset) => (
          <Button
            key={preset.label}
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            onClick={() => setDateRange(preset.getValue())}
          >
            {preset.label}
          </Button>
        ))}
      </div>
      
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="h-8 justify-start text-left font-normal"
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {format(dateRange.from, "dd/MM/yyyy", { locale: ptBR })} -{" "}
            {format(dateRange.to, "dd/MM/yyyy", { locale: ptBR })}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            initialFocus
            mode="range"
            defaultMonth={dateRange.from}
            selected={{ from: dateRange.from, to: dateRange.to }}
            onSelect={(range) => {
              if (range?.from && range?.to) {
                setDateRange({ from: range.from, to: range.to });
              } else if (range?.from) {
                setDateRange({ from: range.from, to: range.from });
              }
            }}
            numberOfMonths={2}
            locale={ptBR}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}
