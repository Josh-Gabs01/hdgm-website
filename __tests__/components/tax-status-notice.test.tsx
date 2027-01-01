import React from 'react'
import { render, screen } from '@testing-library/react'

import Footer from '@/components/footer'
import Donate from '@/components/home-page/SupportFreeForCharity'
import DonationPolicy from '@/app/donation-policy/page'
import { siteConfig, taxStatusNotice } from '@/lib/site.config'
import { asCharitySite, restoreSiteConfig } from '../helpers/site-identity'

// Donors must be told where the organization's tax-exempt status stands while
// it holds none: the notice appears beside the Donate button, in the donation
// policy and in the footer of every page — and disappears, everywhere, the
// moment `taxStatusLabel` claims the status, so the two can never disagree.
const NOTICE = "Riverbend Test Pantry's application for 501(c)(3) status is pending with the IRS."

describe('tax-status notice', () => {
  afterEach(() => restoreSiteConfig())

  it('is shown in the Donate section, the donation policy and the footer', () => {
    asCharitySite({ taxStatusLabel: '', taxStatusNotice: NOTICE })
    for (const ui of [<Donate key="d" />, <DonationPolicy key="p" />, <Footer key="f" />]) {
      const { unmount } = render(ui)
      expect(screen.getByText(NOTICE)).toBeInTheDocument()
      unmount()
    }
  })

  it('keeps the policy from calling donations tax-deductible while pending', () => {
    asCharitySite({ taxStatusLabel: '', taxStatusNotice: NOTICE })
    const { container } = render(<DonationPolicy />)
    expect(container.textContent).toMatch(/donations may not be tax-deductible/)
    expect(container.textContent).not.toMatch(/is a qualified 501\(c\)\(3\)/)
  })

  it('is dropped everywhere once the status is held', () => {
    asCharitySite({ taxStatusLabel: 'a US 501c3 Non Profit', taxStatusNotice: NOTICE })
    expect(taxStatusNotice()).toBeNull()
    for (const ui of [<Donate key="d" />, <DonationPolicy key="p" />, <Footer key="f" />]) {
      const { unmount } = render(ui)
      expect(screen.queryByText(NOTICE)).toBeNull()
      unmount()
    }
  })

  it('shows nothing when no notice is configured', () => {
    asCharitySite({ taxStatusLabel: '', taxStatusNotice: '' })
    expect(taxStatusNotice()).toBeNull()
  })

  it('tells donors the recognised status beside the Donate button once it is held', () => {
    asCharitySite({ taxStatusLabel: 'a 501(c)(3) nonprofit organization', taxStatusNotice: NOTICE })
    render(<Donate />)
    expect(
      screen.getByText(
        'Riverbend Test Pantry is a 501(c)(3) nonprofit organization. Donations are tax-deductible to the extent allowed by law.'
      )
    ).toBeInTheDocument()
  })

  // The IRS determination letter arrived in December 2026: the site must claim
  // the status and carry no trace of the pending notice.
  it('this site states its 501(c)(3) status and no longer says pending', () => {
    expect(siteConfig.taxStatusLabel).toBe('a 501(c)(3) nonprofit organization')
    expect(siteConfig.nonprofitStatus).toBe('https://schema.org/Nonprofit501c3')
    expect(taxStatusNotice()).toBeNull()
    for (const ui of [<Donate key="d" />, <DonationPolicy key="p" />, <Footer key="f" />]) {
      const { container, unmount } = render(ui)
      expect(container.textContent).not.toMatch(/pending/i)
      unmount()
    }
    const { container } = render(<DonationPolicy />)
    expect(container.textContent).toMatch(/is a qualified 501\(c\)\(3\) nonprofit organization/)
    expect(container.textContent).toMatch(/tax-deductible to the full extent allowed by law/)
    expect(container.textContent).toMatch(
      /effective October 5, 2026, so donations made on or after that date are deductible\./
    )
  })

  it('says since when donations are deductible only when the date is configured', () => {
    asCharitySite({ taxStatusLabel: 'a US 501c3 Non Profit', taxExemptSince: 'March 1, 2020' })
    const dated = render(<DonationPolicy />)
    expect(dated.container.textContent).toMatch(
      /allowed by law\. The IRS recognizes this status as effective March 1, 2020, so donations made on or after that date are deductible\. Please consult/
    )
    dated.unmount()
    asCharitySite({ taxStatusLabel: 'a US 501c3 Non Profit', taxExemptSince: '' })
    const undated = render(<DonationPolicy />)
    expect(undated.container.textContent).not.toMatch(/on or after/)
    expect(undated.container.textContent).toMatch(/allowed by law\. Please consult/)
  })

  it('never dates an exemption the organization does not hold', () => {
    asCharitySite({ taxStatusLabel: '', taxExemptSince: 'March 1, 2020' })
    const { container } = render(<DonationPolicy />)
    expect(container.textContent).not.toMatch(/on or after/)
  })
})
