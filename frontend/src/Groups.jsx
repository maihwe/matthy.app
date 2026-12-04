import { ArrowLeft, ArrowRight, ChevronRight, UsersRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Loading, Problem, Status, label } from './components';

function useResource(request, path) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    request(path, { signal: controller.signal }).then(
      (response) => {
        if (!controller.signal.aborted) setResult({ path, attempt, response });
      },
      (error) => {
        if (!controller.signal.aborted) setResult({ path, attempt, error });
      },
    );
    return () => controller.abort();
  }, [request, path, attempt]);

  const current = result?.path === path && result.attempt === attempt ? result : {};
  return { ...current, retry: () => setAttempt((count) => count + 1) };
}

function PagedList({ request, path, empty, children }) {
  const [cursors, setCursors] = useState([]);
  const cursor = cursors.at(-1);
  const query = cursor ? `?${new URLSearchParams({ cursor })}` : '';
  const { response, error, retry } = useResource(request, path + query);
  if (error?.status === 403 || error?.status === 404) {
    return <Problem error={error} message="You don’t have access to this list." />;
  }
  if (error) return <Problem error={error} retry={retry} />;
  if (!response) return <Loading />;
  const next = response.pagination.next_cursor;

  return (
    <>
      {response.data.length ? children(response.data) : <p className="panel feedback">{empty}</p>}
      {(cursors.length > 0 || next) && (
        <nav className="pagination" aria-label="Pagination">
          <button
            className="button secondary"
            type="button"
            disabled={!cursors.length}
            onClick={() => setCursors(cursors.slice(0, -1))}
          >
            <ArrowLeft size={16} aria-hidden="true" /> Previous
          </button>
          <span>Page {cursors.length + 1}</span>
          <button
            className="button secondary"
            type="button"
            disabled={!next}
            onClick={() => setCursors([...cursors, next])}
          >
            Next <ArrowRight size={16} aria-hidden="true" />
          </button>
        </nav>
      )}
    </>
  );
}

export function Groups({ request }) {
  return (
    <>
      <header className="page-heading">
        <h1>My Groups</h1>
        <p>Select a group to see its details and members.</p>
      </header>
      <PagedList request={request} path="/groups/" empty="You don’t belong to any groups yet.">
        {(groups) => (
          <ul className="group-list">
            {groups.map((group) => (
              <li key={group.id}>
                <Link className="panel group-card" to={`/groups/${group.id}/`}>
                  <div className="group-card-top">
                    <span className="group-icon"><UsersRound size={21} aria-hidden="true" /></span>
                    <Status value={group.status} />
                  </div>
                  <h2>{group.name}</h2>
                  <p>{label(group.group_type)}</p>
                  {group.description && <p className="group-description">{group.description}</p>}
                  <span className="card-link">View group <ChevronRight size={17} aria-hidden="true" /></span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </PagedList>
    </>
  );
}

function Members({ request, groupId, user }) {
  return (
    <section className="group-members" aria-labelledby="members-heading">
      <h2 id="members-heading">Members</h2>
      <PagedList request={request} path={`/groups/${groupId}/members/`} empty="There are no members to show.">
        {(members) => (
          <div className="panel table-panel">
            <table className="members-table" aria-labelledby="members-heading">
              <thead><tr><th scope="col">Member</th><th scope="col">Status</th><th scope="col">Roles</th></tr></thead>
              <tbody>
                {members.map((member) => (
                  <tr key={member.id}>
                    <th scope="row">
                      {member.user === user.id ? `${user.full_name} (you)` : <code>{member.user}</code>}
                    </th>
                    <td><Status value={member.status} /></td>
                    <td>
                      {member.roles.length ? (
                        <ul className="roles">
                          {member.roles.map((role) => <li key={role.id}>{role.name}</li>)}
                        </ul>
                      ) : 'No roles assigned'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </PagedList>
    </section>
  );
}

export function Group({ request, user }) {
  const { groupId } = useParams();
  const { response, error, retry } = useResource(request, `/groups/${groupId}/`);
  const group = response?.data;

  return (
    <>
      <Link className="back-link" to="/"><ArrowLeft size={17} aria-hidden="true" /> My Groups</Link>
      {!group && (
        <header className="page-heading"><h1>Group details</h1></header>
      )}
      {error?.status === 403 || error?.status === 404 ? (
        <Problem error={error} message="This group is unavailable or you don’t have access to it." />
      ) : error ? (
        <Problem error={error} retry={retry} />
      ) : !group ? (
        <Loading />
      ) : (
        <>
          <header className="page-heading">
            <div className="group-title"><h1>{group.name}</h1><Status value={group.status} /></div>
            {group.description && <p>{group.description}</p>}
          </header>
          <dl className="panel group-facts">
            <div><dt>Group type</dt><dd>{label(group.group_type)}</dd></div>
            <div><dt>Membership</dt><dd>{label(group.membership_mode)}</dd></div>
            <div><dt>Approval required</dt><dd>{group.requires_membership_approval ? 'Yes' : 'No'}</dd></div>
          </dl>
          <Members key={group.id} request={request} groupId={group.id} user={user} />
        </>
      )}
    </>
  );
}
