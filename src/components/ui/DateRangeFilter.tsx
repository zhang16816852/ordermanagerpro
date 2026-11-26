import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CalendarIcon } from 'lucide-react';
import { format, startOfMonth, endOfMonth, subMonths, startOfQuarter, endOfQuarter, subQuarters, startOfYear, endOfYear } from 'date-fns';
import { zhTW } from 'date-fns/locale';

export interface DateRangeValue {
  from?: Date;
  to?: Date;
}

interface DateRangeFilterProps {
  value: DateRangeValue;
  onChange: (value: DateRangeValue) => void;
  label?: string;
  placeholder?: string;
  className?: string;
}

const MONTH_OPTIONS = Array.from({ length: 12 }, (_, i) => {
  const d = new Date(new Date().getFullYear(), i, 1);
  return { value: `${d.getFullYear()}-${i + 1}`, label: format(d, 'yyyy年MM月', { locale: zhTW }) };
});

export function DateRangeFilter({ value, onChange, label, placeholder = '選擇日期範圍', className }: DateRangeFilterProps) {
  const [calendarMonth, setCalendarMonth] = useState<Date>(value.from || new Date());

  const setMonthRange = (d: Date) => {
    onChange({ from: startOfMonth(d), to: endOfMonth(d) });
  };

  return (
    <div className="flex items-center gap-1.5">
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className={`h-9 justify-start text-left font-normal ${!value.from ? 'text-muted-foreground' : ''} ${className || ''}`}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {value.from ? (
              value.to && !isSameDay(value.from, value.to) ? (
                <>{format(value.from, 'yyyy/MM/dd')} ~ {format(value.to, 'yyyy/MM/dd')}</>
              ) : (
                format(value.from, 'yyyy/MM/dd')
              )
            ) : (
              <span>{placeholder}</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <div className="flex flex-wrap items-center gap-1 border-b p-2">
            <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => onChange({ from: startOfMonth(new Date()), to: endOfMonth(new Date()) })}>
              本月
            </Button>
            <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setMonthRange(subMonths(new Date(), 1))}>
              上月
            </Button>
            <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => onChange({ from: startOfQuarter(new Date()), to: endOfQuarter(new Date()) })}>
              本季
            </Button>
            <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => { const q = subQuarters(new Date(), 1); onChange({ from: startOfQuarter(q), to: endOfQuarter(q) }); }}>
              上季
            </Button>
            <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => onChange({ from: startOfYear(new Date()), to: endOfYear(new Date()) })}>
              今年
            </Button>
            <Select onValueChange={(v) => { const [y, m] = v.split('-').map(Number); setMonthRange(new Date(y, m - 1, 1)); }}>
              <SelectTrigger className="h-7 w-[110px] text-xs">
                <SelectValue placeholder="選月份" />
              </SelectTrigger>
              <SelectContent>
                {MONTH_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {value.from && (
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => onChange({})}>
                清除
              </Button>
            )}
          </div>
          <Calendar
            mode="range"
            month={calendarMonth}
            onMonthChange={setCalendarMonth}
            selected={value as any}
            onSelect={(range) => {
              const resolved = range?.from && !range.to ? { from: range.from, to: range.from } : (range || {});
              onChange(resolved);
            }}
            numberOfMonths={2}
            locale={zhTW}
          />
        </PopoverContent>
      </Popover>
      {label && <span className="text-muted-foreground text-xs">{label}</span>}
    </div>
  );
}

function isSameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}