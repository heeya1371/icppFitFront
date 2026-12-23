const PATHS = {
  cap: 'M12 5L2.500 9.300 12 13.600l9.500-4.300zM6.500 11.500v4.300c3.200 2.400 7.800 2.400 11 0v-4.300M21.500 9.300v5.200',
  home: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  spark: 'M11 4l2 5.800 5.800 2.200-5.800 2.200L11 20l-2-5.800L3.200 12 9 9.800zM19 3.500v4M17 5.500h4',
  search: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500L20 20',
  calendar: 'M4 6h16v14H4zM4 10.500h16M8 3.500v4M16 3.500v4',
  chart: 'M4 20h16M7 17v-4M12 17V8M17 17V4.500',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20.500c.6-4 3.600-6 7.500-6s6.900 2 7.500 6',
  notice: 'M6 3.500h12v17H6zM9 8h6M9 12h6M9 16h3',
  logout: 'M14 4H5v16h9M10 12h10M16.500 8.500L20 12l-3.500 3.500',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6L6 18',
}

/** 장식용 선 아이콘. 뜻은 항상 글자나 aria-label로 전한다. */
export default function Icon({ name, className = 'size-5' }) {
  return (
    <svg className={`shrink-0 ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>
  )
}
