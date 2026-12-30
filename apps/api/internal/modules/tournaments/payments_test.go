package tournaments

import (
	"testing"
	"time"
)

func TestSalesOpen(t *testing.T) {
	dates := []string{"2027-06-17", "2027-06-07"}
	// 23:30 do último dia em São Paulo já é dia 18 em UTC.
	lastNight := time.Date(2027, 6, 18, 2, 30, 0, 0, time.UTC)
	cases := []struct {
		name   string
		status string
		dates  []string
		now    time.Time
		want   bool
	}{
		{"before", "open", dates, time.Date(2027, 1, 1, 0, 0, 0, 0, time.UTC), true},
		{"last day", "open", dates, lastNight, true},
		{"over", "open", dates, lastNight.Add(time.Hour), false},
		{"closed", "closed", dates, time.Date(2027, 1, 1, 0, 0, 0, 0, time.UTC), false},
		{"no dates", "open", nil, lastNight, false},
	}
	for _, c := range cases {
		if got := salesOpen(c.status, c.dates, c.now); got != c.want {
			t.Errorf("%s: got %v", c.name, got)
		}
	}
}
