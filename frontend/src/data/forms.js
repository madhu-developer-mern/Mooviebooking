const today = new Date().toISOString().slice(0, 10);

export const initialRailwayForm = {
  from_city: "Bengaluru",
  to_city: "Hyderabad",
  travel_date: today,
  seat_class: "Sleeper",
  seats: 1
};

export const initialBusForm = {
  operator: "Orange Travels",
  from_city: "Bengaluru",
  to_city: "Mysuru",
  travel_date: today,
  seats: 1
};
