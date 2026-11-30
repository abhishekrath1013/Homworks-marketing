/* Settings for this landing page. Edit these values only. */
window.LANDING = {
  /* Where enquiry form submissions are sent. Paste a form-service or Google Apps Script URL that accepts a POST.
     While this is empty, the form hands the enquiry to WhatsApp instead and the visitor presses Send there. */
  leadEndpoint: '',

  /* WhatsApp number for the fallback above: country code first, digits only (same number as the main website). */
  whatsapp: '918925811898',

  /* Video files or addresses (.mp4). The factory film takes the place of the factory photo; leave it empty to show the photo.
     The testimonial entry is a home walkthrough until the real customer video is supplied. */
  videos: { factory: 'assets/video/homworks-factory-film.mp4', story: 'assets/video/home-tour.mp4' },

  /* Social profile links for the footer icons. An empty value leaves that icon unlinked. */
  social: { instagram: 'https://www.instagram.com/homworksinteriors/', facebook: 'https://www.facebook.com/homworksinteriors', x: '', linkedin: 'https://www.linkedin.com/company/homworksinteriors/' }
};
