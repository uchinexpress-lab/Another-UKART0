const deliveryShort =
  location?.zone === 'island'
    ? '30 mins'
    : location?.zone === 'outside_lagos'
    ? 'Coming Soon'
    : 'Next Day';
