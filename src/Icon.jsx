const PATHS = {
  spark: 'M12 3l2.2 6.3L20.5 12l-6.3 2.7L12 21l-2.2-6.3L3.5 12l6.3-2.7zM19 3v4M17 5h4',
  calendar: 'M4 6h16v14H4zM4 10.5h16M8 3v5M16 3v5M9 15.5l2.2 2L15 13.5',
  chart: 'M4 20h16M7 20v-6M12 20V9M17 20V4',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c.6-4 3.6-6 7.5-6s6.900 2 7.500 6',
  job: 'M3.500 8h17v11.500h-17zM9 8V4.500h6V8M3.500 13h17M12 12v2.500',
  tech: 'M3.500 5h17v11.500h-17zM8.500 20h7M12 16.500V20M10 8.500l-2.200 2.300L10 13M14 8.500l2.200 2.300L14 13',
  care: 'M12 20S4 15.200 4 9.600A4.300 4.300 0 0 1 12 7.400a4.300 4.300 0 0 1 8 2.200C20 15.200 12 20 12 20z',
  global: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM3.500 12h17M12 3.500c-5 5-5 12 0 17M12 3.500c5 5 5 12 0 17',
  study: 'M12 6.500C9.500 4.700 6.500 4.500 3.500 5v13.500c3-.5 6-.300 8.500 1.500 2.500-1.800 5.500-2 8.500-1.500V5c-3-.5-6-.300-8.500 1.500zM12 6.500V20',
}

/** 장식용 선 아이콘. 뜻은 항상 옆의 글자로 전한다. */
export default function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={PATHS[name]} /></svg>
  )
}
