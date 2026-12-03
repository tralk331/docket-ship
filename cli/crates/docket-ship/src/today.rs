//! Today's local date, for a new decision's `date`. The standard library only
//! knows UTC, and D-0019 allows no date crate, so this asks the OS directly.

/// YYYY-MM-DD in the local time zone.
pub fn today() -> String {
    let (y, m, d) = local_date();
    format!("{y:04}-{m:02}-{d:02}")
}

#[cfg(windows)]
fn local_date() -> (u32, u32, u32) {
    #[repr(C)]
    #[derive(Default)]
    struct SystemTime {
        year: u16,
        month: u16,
        day_of_week: u16,
        day: u16,
        hour: u16,
        minute: u16,
        second: u16,
        milliseconds: u16,
    }
    #[link(name = "kernel32")]
    unsafe extern "system" {
        fn GetLocalTime(time: *mut SystemTime);
    }
    let mut t = SystemTime::default();
    // SAFETY: GetLocalTime only writes the struct it is given.
    unsafe { GetLocalTime(&mut t) };
    (t.year.into(), t.month.into(), t.day.into())
}

#[cfg(unix)]
fn local_date() -> (u32, u32, u32) {
    // The leading fields of `struct tm`, which every libc lays out alike; the
    // padding covers the fields that differ (tm_gmtoff, tm_zone).
    #[repr(C)]
    struct Tm {
        sec: i32,
        min: i32,
        hour: i32,
        mday: i32,
        mon: i32,
        year: i32,
        wday: i32,
        yday: i32,
        isdst: i32,
        rest: [u64; 4],
    }
    unsafe extern "C" {
        fn localtime_r(time: *const i64, out: *mut Tm) -> *mut Tm;
    }
    let now = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(0, |d| d.as_secs() as i64);
    let mut tm = Tm { sec: 0, min: 0, hour: 0, mday: 1, mon: 0, year: 70, wday: 0, yday: 0, isdst: 0, rest: [0; 4] };
    // SAFETY: localtime_r reads `now` and writes only the struct it is given,
    // which is at least as large as the platform's `struct tm`.
    let ok = unsafe { !localtime_r(&now, &mut tm).is_null() };
    if !ok {
        return utc_date(now);
    }
    ((tm.year + 1900) as u32, (tm.mon + 1) as u32, tm.mday as u32)
}

#[cfg(not(any(windows, unix)))]
fn local_date() -> (u32, u32, u32) {
    let now = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map_or(0, |d| d.as_secs() as i64);
    utc_date(now)
}

/// The civil date of a Unix time, in UTC (Howard Hinnant's algorithm).
#[allow(dead_code)]
fn utc_date(secs: i64) -> (u32, u32, u32) {
    let days = secs.div_euclid(86_400);
    let z = days + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = yoe + era * 400 + i64::from(m <= 2);
    (y as u32, m as u32, d as u32)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn utc_dates() {
        assert_eq!(utc_date(0), (1970, 1, 1));
        assert_eq!(utc_date(1_764_720_000), (2025, 12, 3));
    }

    #[test]
    fn today_is_a_date() {
        let t = today();
        assert_eq!(t.len(), 10, "{t}");
        assert_eq!(&t[4..5], "-");
    }
}
