import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap py-24 lg:py-36">
      <h1 className="display max-w-[16ch] text-title text-oxblood">That page has been cut</h1>
      <p className="mt-6 max-w-[48ch] text-lead text-mute">The link may be old, or there&apos;s a typo in the address. These should get you back on track.</p>
      <p className="mt-8 flex flex-wrap gap-3"><Link href="/book" className="btn btn-red px-8">Book an appointment</Link><Link href="/services" className="btn btn-line px-8">See services</Link><Link href="/find-booking" className="btn btn-line px-8">Find my booking</Link></p>
    </div>
  );
}
