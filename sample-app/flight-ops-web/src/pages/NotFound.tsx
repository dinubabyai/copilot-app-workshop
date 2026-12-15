import { Link } from 'react-router-dom';
import { StateMessage } from '../components/StateMessage';

export function NotFound() {
  return (
    <>
      <h1 className="visually-hidden">Page not found</h1>
      <StateMessage
        title="This page has taxied away"
        action={
          <Link to="/" className="button-primary">
            Back to departures
          </Link>
        }
      >
        The page you were looking for doesn&apos;t exist.
      </StateMessage>
    </>
  );
}
