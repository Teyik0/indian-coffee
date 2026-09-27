"use client";

import { format } from "date-fns";
import { fr as dateFnsFr } from "date-fns/locale";
import { CalendarDaysIcon, ChevronDownIcon } from "lucide-react";
import { useCallback, useState } from "react";
import { fr as dayPickerFr } from "react-day-picker/locale";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

interface DatePickerProps {
  "aria-invalid"?: boolean;
  className?: string;
  date?: Date;
  disabled?: boolean;
  disabledDates?: Date[];
  id?: string;
  maxDate?: Date;
  minDate?: Date;
  onDateChange?: (date: Date | undefined) => void;
  placeholder?: string;
  popoverClassName?: string;
}

export function DatePicker({
  date,
  onDateChange,
  placeholder = "Choisir une date",
  className,
  id,
  "aria-invalid": ariaInvalid,
  disabled,
  disabledDates,
  minDate,
  maxDate,
  popoverClassName,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const displayedDate = date
    ? format(date, "EEEE d MMMM yyyy", { locale: dateFnsFr })
    : placeholder;
  const unavailableDates = [
    ...(minDate ? [{ before: minDate }] : []),
    ...(maxDate ? [{ after: maxDate }] : []),
    ...(disabledDates ?? []),
  ];

  const selectDate = useCallback(
    (nextDate: Date | undefined) => {
      onDateChange?.(nextDate);
      if (nextDate) {
        setOpen(false);
      }
    },
    [onDateChange]
  );

  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger
        render={
          <Button
            aria-invalid={ariaInvalid}
            className={cn(
              "h-10 w-full justify-start gap-2 px-3 text-left font-normal data-[empty=true]:text-muted-foreground",
              className
            )}
            data-empty={!date}
            disabled={disabled}
            id={id}
            type="button"
            variant="outline"
          />
        }
      >
        <CalendarDaysIcon data-icon="inline-start" />
        <span className="truncate">{displayedDate}</span>
        <ChevronDownIcon
          className="ml-auto text-muted-foreground"
          data-icon="inline-end"
        />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className={cn("w-auto max-w-[calc(100vw-2rem)] p-0", popoverClassName)}
      >
        <Calendar
          autoFocus
          className="p-3 [--cell-size:--spacing(8)]"
          defaultMonth={date ?? minDate}
          disabled={unavailableDates}
          endMonth={maxDate}
          locale={dayPickerFr}
          mode="single"
          onSelect={selectDate}
          selected={date}
          startMonth={minDate}
        />
      </PopoverContent>
    </Popover>
  );
}
